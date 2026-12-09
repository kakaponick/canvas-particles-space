// The light echo of a blast on its dust (F11): light leaves the blast in every direction and lights a grain
// of dust when it gets there, and the camera sees that grain lit once the grain's own light has come to it
// along its path, bent by the hole the blast stands at. The dust is a sheet square to the line of sight, Dust
// Depth from the blast toward the camera (where it lies is the scene's choice; a cloud of some thickness would
// light at each grain's own depth, a march along the ray).
//
// Lengths are in the hole's Schwarzschild radii, or in any one unit where no hole bends the light; the camera
// stands 1 / u from the blast, and a pixel looks theta off the blast's direction, slope = tan(theta) (the
// scene's camera, cameraAt in lens_trace.ts). What a grain hands back: its place across the line of sight on
// the pixel's side (below 0 on the other, where the ray went round the hole), its distance from the blast,
// and tau, how much later than the blast's own light the camera sees it lit, all three in that unit. A grain
// is seen lit while its distance plus tau is within the light's front, and struck while its distance plus the
// matter's speed times tau is within the matter's: both fronts grow at one pace from the blast.
//
// Straight light (no hole, or the lens off): the grain where the ray meets the sheet, tau its two legs less
// the camera's, |P| + |C - P| - |C|: an ellipsoid round the blast and the camera, the paraboloid
// R^2 = (c t)^2 + 2 c t z of a far camera. Round a hole (the blast at it, its light radial): the ray is
// followed from the camera in its own plane (u'' = 3/2 u^2 - u in the angle phi round the hole, r_s = 1)
// until it meets the sheet, its time dt / dphi = 1 / (b u^2 (1 - u)) taken as the chords of its steps plus
// what the clock adds past a chord, 1 / (b u (1 - u)) - b u / (1 + sqrt(1 + b^2 u^3)), which stays small
// where u does, and tau is that time less the radial light's from the grain's radius r to the camera's,
// (D - r) + ln((D - 1) / (r - 1)): the blast's own radial legs share their start, so how deep in the well its
// light sets out cancels.

// The card's ray: a step of at most 0.3 radian round the hole, no more than the angle the ray has turned from
// the blast's direction near the camera, where the ray barely bends, and never more than takes the ray halfway
// out to infinity once it leaves the hole, and 32 steps at most, some 11 a pixel. Against the ray followed in
// steps of 0.0001 rad, a grain's place and seen time hold within 0.8% (scripts/mirrors/rows.mjs, "echoGrain, round a
// hole") for cameras from 29 to 3000 Schwarzschild radii and sheets from 190 radii behind the blast to 10 in
// front, rays within 5% of the shadow's edge included. Frame time holds the step: at most 0.1 rad and 64 steps
// held 0.17% and took the composite from 365 to 810 us at 1920 x 1080 on an RTX 3070 while a blast was out
export const ECHO_STEP = 0.3
export const ECHO_STEPS = 32

export const ECHO_GLSL = `  // What light's clock adds past a chord of the ray, per radian round the hole (blast_echo.ts)
  float echoClock (float v, float b) {
    return 1.0 / (b * v * (1.0 - v)) - b * v / (1.0 + sqrt(1.0 + b * b * v * v * v));
  }

  // The grain of the blast's dust a pixel shows (blast_echo.ts): the pixel slope = tan(theta) off the blast's
  // direction, the camera 1 / u from it, the sheet depth toward the camera, the share of the hole's bend shown.
  // (its place across the line of sight on the pixel's side, its distance from the blast, tau), y below 0 where
  // there is none
  vec3 echoGrain (float slope, float u, float depth, float traced) {
    float facing = 1.0 / sqrt(1.0 + slope * slope);
    float far = 1.0 / u;
    if (depth >= far) return vec3(0.0, -1.0, 0.0);
    float aside = slope * facing;
    float way = (far - depth) / facing;
    float across = way * aside;
    float away = sqrt(depth * depth + across * across);
    vec3 straight = vec3(across, away, away + way - far);
    if (traced <= 0.0) return straight;
    // The ray in its plane, phi from the camera's direction
    float b = aside / (u * sqrt(1.0 - u));
    float v = u;
    float w = sqrt(max(1.0 / (b * b) - v * v * (1.0 - v), 0.0));
    float phi = 0.0;
    vec2 at = vec2(far, 0.0);
    float time = 0.0;
    for (int i = 0; i < ${ECHO_STEPS}; i++) {
      float h = min(min(${ECHO_STEP.toFixed(1)}, phi + aside), w < 0.0 ? 0.5 * v / -w : ${ECHO_STEP.toFixed(1)});
      float v2 = v + 0.5 * h * w;
      float w2 = w + 0.5 * h * (1.5 * v * v - v);
      float v3 = v + 0.5 * h * w2;
      float w3 = w + 0.5 * h * (1.5 * v2 * v2 - v2);
      float v4 = v + h * w3;
      float w4 = w + h * (1.5 * v3 * v3 - v3);
      float nv = v + h / 6.0 * (w + 2.0 * w2 + 2.0 * w3 + w4);
      float nw = w + h / 6.0 * ((1.5 * v * v - v) + 2.0 * (1.5 * v2 * v2 - v2) + 2.0 * (1.5 * v3 * v3 - v3) + (1.5 * v4 * v4 - v4));
      if (!(nv > 0.0) || nv >= 1.0) return vec3(0.0, -1.0, 0.0);
      float dt = h / 6.0 * (echoClock(v, b) + 2.0 * echoClock(v2, b) + 2.0 * echoClock(v3, b) + echoClock(v4, b));
      phi += h;
      vec2 next = vec2(cos(phi), sin(phi)) / nv;
      if (next.x <= depth) {
        float share = (at.x - depth) / (at.x - next.x);
        float side = at.y + (next.y - at.y) * share;
        float from = sqrt(depth * depth + side * side);
        float tau = time + length(vec2(at.x - depth, at.y - side)) + dt * share - (far - from) - log((far - 1.0) / (from - 1.0));
        return mix(straight, vec3(side, from, tau), traced);
      }
      time += length(next - at) + dt;
      v = nv;
      w = nw;
      at = next;
    }
    return vec3(0.0, -1.0, 0.0);
  }`

/** The grain a pixel slope = tan(theta) off the blast shows with straight light: echoGrain's own closed form. */
export function echoStraight (slope: number, u: number, depth: number): [number, number, number] {
  const far = 1 / u
  if (depth >= far) return [0, -1, 0]
  const facing = 1 / Math.sqrt(1 + slope * slope)
  const way = (far - depth) / facing
  const across = way * slope * facing
  const away = Math.hypot(depth, across)
  return [across, away, away + way - far]
}

/**
 * The grain the same pixel shows round a hole the blast stands at, the ray followed in even steps of `step`
 * radians and its time as the plain integral of dt / dphi: the reference echoGrain is held to.
 */
export function echoTraced (slope: number, u: number, depth: number, step = 0.0001): [number, number, number] {
  const far = 1 / u
  if (depth >= far) return [0, -1, 0]
  const aside = slope / Math.sqrt(1 + slope * slope)
  const b = aside / (u * Math.sqrt(1 - u))
  const pull = (v: number) => 1.5 * v * v - v
  const clock = (v: number) => 1 / (b * v * v * (1 - v))
  let v = u
  let w = Math.sqrt(Math.max(1 / (b * b) - v * v * (1 - v), 0))
  let phi = 0
  let time = 0
  let x = far
  let y = 0
  const most = Math.ceil(2 * Math.PI / step)
  for (let i = 0; i < most; i++) {
    const v2 = v + 0.5 * step * w
    const w2 = w + 0.5 * step * pull(v)
    const v3 = v + 0.5 * step * w2
    const w3 = w + 0.5 * step * pull(v2)
    const v4 = v + step * w3
    const w4 = w + step * pull(v3)
    const nv = v + step / 6 * (w + 2 * w2 + 2 * w3 + w4)
    const nw = w + step / 6 * (pull(v) + 2 * pull(v2) + 2 * pull(v3) + pull(v4))
    if (!(nv > 0) || nv >= 1) return [0, -1, 0]
    const dt = step / 6 * (clock(v) + 2 * clock(v2) + 2 * clock(v3) + clock(v4))
    phi += step
    const nx = Math.cos(phi) / nv
    const ny = Math.sin(phi) / nv
    if (nx <= depth) {
      const share = (x - depth) / (x - nx)
      const side = y + (ny - y) * share
      const from = Math.hypot(depth, side)
      return [side, from, time + dt * share - (far - from) - Math.log((far - 1) / (from - 1))]
    }
    v = nv
    w = nw
    time += dt
    x = nx
    y = ny
  }
  return [0, -1, 0]
}
