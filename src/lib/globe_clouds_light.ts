// The light a cloud throws back (globe_clouds.ts): sunlight that falls on it and is thrown from droplet to droplet until it leaves.
//
// - A droplet takes none of the visible light and throws it on by Mie's law, over half of it so nearly straight ahead that the
//   light goes on as if it had met nothing: that share is left in the sunbeam (`CLOUD_TURNS` is the rest), and what is thrown
//   aside goes as `cloudThrows` says, a closed form of Mie's for a cloud's droplets, 10 microns in effective radius, at 550
//   nanometres, the white bow at 142 degrees and the glory at 180 with it.
// - Light thrown once leaves a slab as that law has it, exactly. What is thrown many times is a closed form of the slab's
//   thickness and the sun's height: how much of it comes back in all (`cloudBack`), and which way it leaves (`cloudSends`).
//   Both were fitted to a Monte Carlo of the slab (scripts/cloud_slab/slab.py) and are held to it by scripts/laws/clouds.mjs.
//
// - A ray gathers that light place by place (`cloudGlows`): thrown once, what the sun has left there; thrown many times, a share that
//   fades inward from the nearest open side and adds up over a level slab to the closed form.
//
// Taken as a simplification by the operator's standing word of 09.12.2026 on 26.12.2026: the many throws are a level slab's
// without end, and a place in a heap has them as in the slab that has the same thickness to its open side and toward the sun, but for
// a share the whole field has alike. Held against light traced droplet to droplet through fields of heaps and a sheet, it gives a
// pixel's light at a sun 2 degrees up from the darkest twentieth to the brightest within a tenth, at 10 and 40 degrees the mean within a
// quarter; what it leaves out is where in a heap the light wanders. Nature's is hundreds of throws a pixel.

/** The share of the light a droplet meets that it turns aside, off its forward peak */
export const CLOUD_TURNS = 0.5414588
/** The mean cosine a droplet throws light by, its peak and all: what tells how fast a thick cloud lets light through */
export const CLOUD_ONWARD = 0.8640435

export const CLOUD_LIGHT_GLSL = `
const float CLOUD_TURNS = ${CLOUD_TURNS};
const float CLOUD_ONWARD = ${CLOUD_ONWARD};
// How much of a thick cloud's thickness light has to work through: 3/4 (1 - the mean cosine)
const float CLOUD_STOPS = ${(0.75 * (1 - CLOUD_ONWARD)).toFixed(6)};
// The light a droplet turns aside, over the whole sphere CLOUD_TURNS, by the cosine between its way in and its way out
float cloudThrows (float turn) {
  float bow = (turn + 0.788181) / 0.048522;
  return 0.424241 * exp(6.286485 * (turn - 1.0)) + 0.564638 * exp(49.676859 * (turn - 1.0)) + 0.001477
    + 0.023547 / (1.0 + bow * bow) + 0.018566 * exp(-17.345372 * (turn + 1.0));
}
// The share of the sunlight on a level slab that comes back out of it, all throws together, by its optical thickness and the
// sine of the sun's height
float cloudBack (float thick, float sun) {
  float over = CLOUD_STOPS * thick / (0.352048 + sun * (1.075006 - 0.195555 * sun))
    + (0.668692 / (sun + 0.242214) - 0.736577) * (1.0 - exp(-thick * 0.27013 / (sun + 0.13137)));
  return over / (1.0 + over);
}
// The share of it thrown once
float cloudBackOnce (float thick, float sun) {
  return (0.096147 / (sun + 0.156581) - 0.136352 + 0.081184 * sun) * (1.0 - exp(-thick * 1.469575 / (sun + 0.151536)));
}
// What of it was thrown more than once
float cloudSendsMany (float thick, float sun, float out_, float turn) {
  float both = sun + out_;
  float level = 1.433826 * thick / (thick + 15.150747) - 0.95;
  float ahead = 28.150497 / (1.0 + 5.0 * thick) + 4.07177;
  float shape = 1.0 + level * out_ + ahead * exp(4.497327 * (turn - 1.0)) / (both + 0.068147);
  float whole = 1.0 + level * 0.666667 + ahead * (0.082271 / (sun + 0.295361) - 0.106062 + 0.043314 * sun);
  return shape / whole * max(cloudBack(thick, sun) - cloudBackOnce(thick, sun), 0.0);
}
// The light a slab sends back one way, as a matte surface's, 1 where it is as bright as a white one the same sun lights: the
// sines of the sun's height and of the way out, and the cosine between the way in and the way out
float cloudSends (float thick, float sun, float out_, float turn) {
  float both = sun + out_;
  return cloudSendsMany(thick, sun, out_, turn) + 3.14159265 * cloudThrows(turn) / CLOUD_TURNS * (1.0 - exp(-min(CLOUD_TURNS * thick * both / (sun * out_), 60.0))) / both;
}
// The share of light from every side of the sky that comes back
float cloudBackSky (float thick) {
  return CLOUD_STOPS * thick / (1.0 + CLOUD_STOPS * thick);
}
// Of the light that comes evenly from under a level slab, the share that leaves over it scattered, for a unit of what the slab dims of a ray
// going out: all that is neither thrown back down nor goes straight through. A way in and a way out may be changed for each other, so
// what comes back down of the light that leaves one way is what comes back of sunlight that falls in along it
float cloudAside (float thick, float out_) {
  float straight = exp(-CLOUD_TURNS * thick / out_);
  return clamp((1.0 - cloudBack(thick, out_) - straight) / max(1.0 - straight, 1e-4), 0.0, 1.0);
}
// What is left of the sun's own light on the mean over a piece of a ray, weighed by what of the ray each place of it dims: gone the
// thickness of the piece, from and to what stands toward the sun at its ends. A low sun lights but the uppermost metres of a sheet,
// far less than a step
float cloudLeft (float gone, float from, float to) {
  float both = CLOUD_TURNS * (gone + to - from);
  float whole = 1.0 - exp(-CLOUD_TURNS * gone);
  float start = CLOUD_TURNS * from;
  if (whole < 1e-5) return exp(-0.5 * CLOUD_TURNS * (from + to));
  if (abs(both) < 1e-3) return CLOUD_TURNS * gone / whole * exp(-start - 0.5 * both);
  return CLOUD_TURNS * gone * (exp(-start) - exp(-start - both)) / (both * whole);
}
// How the light thrown many times fades inward, for each thickness of cloud a droplet turns light aside in
const float FADES = 0.04;
// What a place in a cloud sends one way, for the light that is dimmed on: gathered through a level slab, cloudSends times the sine of
// the sun's height. The thicknesses from it to its nearest open side and toward the sun, that of the whole cloud there, the sine of
// the way out, the share of the sun's own light left there, the cosine between the way in and the way out, and the sine of the sun's height over the ground there.
// Light thrown many times wanders between a heap and its neighbours: a share of it is the whole field's, as a level cloud there has it
float cloudGlows (float near, float sunward_, float once_, float thick, float out_, float turn, float level_) {
  float sun = clamp((near + 0.002) / (sunward_ + 0.002), 0.004, 1.0);
  float once = 3.14159265 * cloudThrows(turn) / CLOUD_TURNS * once_;
  float even = max(level_, 0.004);
  float round_ = min(0.72 * pow(even, 0.77), 1.0);
  float many = mix(cloudSendsMany(thick, sun, out_, turn) * sun, cloudSendsMany(thick, even, out_, turn) * even, round_);
  float whole = (1.0 - exp(-CLOUD_TURNS * thick * (FADES + 1.0 / out_))) / (1.0 + FADES * out_);
  return once + many * exp(-CLOUD_TURNS * FADES * near) / max(whole, 1e-4);
}
// The same of the sky's light
float cloudGlowsSky (float near, float thick, float out_) {
  float whole = (1.0 - exp(-CLOUD_TURNS * thick * (FADES + 1.0 / out_))) / (1.0 + FADES * out_);
  return cloudBackSky(thick) * exp(-CLOUD_TURNS * FADES * near) / max(whole, 1e-4);
}
`
