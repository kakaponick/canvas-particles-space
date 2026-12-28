// The programs that step a neighbour star's gas (the equations and what they leave out: donor_gas.ts; the pass: donor_gas_pass.ts).
//
// - A cell holds what stands over it, its speed outward, its speed round over a circular orbit's there (so the disc's own fast turn is
//   never told as a small difference of large numbers), and its heat as pressure over mass.
// - gasStep moves mass, turning and energy between the cells (a second-order Godunov scheme: slopes held by van Leer's monotonized limiter, half a
//   step ahead by Hancock's, faces solved by HLLC), then takes the light out. Each cell counts energy in a frame that turns with its
//   own circular orbit.
// - gasTurn carries every ring round by its circular orbit, by whole cells and a rest (Masset's FARGO), which is what lets a step be
//   as long as the gas's own motion asks and not the disc's turn.
// - gasFiner lays a grid from a coarser one, gasLook tells the march (donor_glsl.ts) what it draws.
// Rings run from the first point inward, the finest grid's from a little way into the neighbour, so a body fed that grows or shrinks takes or gives the last ones.

import { FASTEST, GAMMA, GAS_ROUND, GAS_RINGS, NECK, NECK_RINGS, NOTHING, SOUND } from './donor_gas'
import { declareRows, type UniformRows } from './uniform_rows'

export const GAS_ROWS = {
  // The cells round a ring, the rings, an angle between two cells, the grid's edge
  gsGrid: ['round', 'rings', 'cell', 'first'],
  // The neighbour's share of both masses, the body's Schwarzschild radius, a step, the friction
  gsPair: ['share', 'well', 'step', 'drag'],
  // How hard light finds its way out, the gas's depth for what stands over a place, what the star lets go
  gsGas: ['cool', 'deep', 'feed', 'rim'],
  // How steeply the pulls close round the first point, the least heat, how hard the gas is stirred, the time it has run
  gsEdge: ['neck', 'coldest', 'stirred', 'time'],
  // The first point's potential, 1 on the grid that reaches past it into the neighbour's air, how many finer rings another grid lies further out
  // and the sound's speed the gas leaves the star at, which a coarse grid has faster, in the same measure of gas: its cells hold no thinner a stream
  gsTip: ['level', 'air', 'out', 'sound']
} as const satisfies UniformRows

const float = (value: number) => Number.isInteger(value) ? value.toFixed(1) : String(value)

const HEAD = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
${declareRows(GAS_ROWS)}
  uniform sampler2DArray u_gsGasMap; // over a place, outward, round, heat
  const float GAMMA = ${float(GAMMA)};
  const float SOUND = ${float(SOUND)};
  const int NECK_RINGS = ${NECK_RINGS};
  const float NOTHING = ${float(NOTHING)};
#define COLDEST u_gsEdge_coldest
  const float TAU = 6.283185307;
`

const PLACES = `  float ringAt (float row) { return u_gsGrid_first * exp(-row * u_gsGrid_cell); }
  // A circular orbit's speed round the body fed, whose pull is GM / (r - r_s)^2
  float circular (float r) { return sqrt((1.0 - u_gsPair_share) * r) / (r - u_gsPair_well); }
`

const RADIATES = `  // What a place radiates: its light's way out of its depth, thick or thin
  float radiates (float over, float heat) {
    float depth = u_gsGas_deep * over;
    return u_gsGas_cool * heat * heat * heat * heat / (depth + 1.0 / depth);
  }
`

export const gasStepFragment = `${HEAD}
  layout(location = 0) out vec4 gas;
${PLACES}${RADIATES}
  // The neighbour's pull on what goes round the body fed, less its pull on the body: outward and round
  vec2 tide (float r, float angle) {
    vec2 out_ = vec2(cos(angle), sin(angle));
    vec2 to = r * out_ - vec2(1.0, 0.0);
    float away = length(to);
    vec2 pull = -u_gsPair_share * to / (away * away * away) - vec2(u_gsPair_share, 0.0);
    return vec2(dot(pull, out_), dot(pull, vec2(-out_.y, out_.x)));
  }

  // Roche's potential in a sound's speeds squared, which air at rest thins by
  float wellAt (float r, float angle) {
    vec2 at = r * vec2(cos(angle), sin(angle)), off = at - vec2(u_gsPair_share, 0.0);
    return ((1.0 - u_gsPair_share) / r + u_gsPair_share / length(at - vec2(1.0, 0.0)) + 0.5 * dot(off, off)) / (u_gsTip_sound * u_gsTip_sound);
  }

  // A number of chance from -1 to 1, by three whole ones
  float chance (ivec3 at) {
    uvec3 k = uvec3(at + 32768) * uvec3(1597334677u, 3812015801u, 2798796415u);
    uint n = (k.x ^ k.y ^ k.z) * 1597334677u;
    n ^= n >> 15;
    n *= 2246822519u;
    return float(n ^ (n >> 13)) * 4.6566129e-10 - 1.0;
  }
  // What stirs the gas at a place, outward and round: eddies 0.13 of the radius deep and a 24th of a turn long, carried round with their ring,
  // each made anew as it has turned by two radians
  vec2 stirs (float row, float angle) {
    float deep = row * u_gsGrid_cell / 0.13 - 0.5, ring = floor(deep), into_ = smoothstep(0.0, 1.0, deep - ring);
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      float own = ring + float(i), r = u_gsGrid_first * exp(-(own + 0.5) * 0.13), turn = circular(r) / r;
      float along = (angle - mod((turn - 1.0) * u_gsEdge_time, TAU)) * 24.0 / TAU, cell_ = floor(along), on = smoothstep(0.0, 1.0, along - cell_);
      float life = 0.5 * turn * u_gsEdge_time, born = floor(life), aged = life - born;
      for (int j = 0; j < 2; j++) for (int k = 0; k < 2; k++) {
        float which = cell_ + float(j);
        which -= 24.0 * floor(which / 24.0);
        ivec3 at = ivec3(int(which) + 24 * int(own), int(born) + k, 7);
        float share = (i == 0 ? 1.0 - into_ : into_) * (j == 0 ? 1.0 - on : on) * (k == 0 ? 1.0 - aged : aged);
        sum += share * vec2(chance(at), chance(at + ivec3(0, 0, 4)));
      }
    }
    return sum;
  }

  // The cells the star's face boils in, each some 0.02 of the distance long and a quarter of a radian old, at a place along its tip
  float boils (float along) {
    float at = along / 0.02, cell_ = floor(at), age = u_gsEdge_time / 0.25, born = floor(age), on = smoothstep(0.0, 1.0, at - cell_), aged = smoothstep(0.0, 1.0, age - born);
    ivec3 one = ivec3(int(cell_), int(born), 5);
    return mix(mix(chance(one), chance(one + ivec3(1, 0, 0)), on), mix(chance(one + ivec3(0, 1, 0)), chance(one + ivec3(1, 1, 0)), on), aged);
  }

  // The star's air past its first point, as isothermal gas goes through a nozzle (Lubow and Shu 1975): at rest deep down, at a sound's speed
  // at the first point, m^2 / 2 - ln m being a half and what the potential has left to fall
  vec4 airAt (float r, float angle) {
    float tip = u_gsTip_level / (u_gsTip_sound * u_gsTip_sound), deep = 0.5 + max(wellAt(r, 0.0) - tip, 0.0), m = exp(-deep);
    for (int k = 0; k < 6; k++) m = exp(0.5 * m * m - deep);
    float over = u_gsGas_feed * exp(0.7 * u_gsEdge_stirred * boils(r * angle)) * exp(min(wellAt(r, angle) - tip, 6.0) + 0.5 - 0.5 * m * m);
    return vec4(over, -m * u_gsTip_sound, r - circular(r), u_gsTip_sound * u_gsTip_sound);
  }

  // The gas of a cell; past the last ring what falls in, past the first the star's air at rest in both pulls (on a coarse grid what it
  // lets go at the first point, by Euler's law of the same air) and what leaves the pair
  vec4 cell (int x, int row) {
    int round_ = int(u_gsGrid_round), rings = int(u_gsGrid_rings);
    x = x < 0 ? x + round_ : x >= round_ ? x - round_ : x;
    if (row >= rings) {
      vec4 last = texelFetch(u_gsGasMap, ivec3(x, rings - 1, 0), 0);
      last.y = min(last.y, 0.0);
      return last;
    }
    if (row < 0) {
      float r = ringAt(float(row) + 0.5), angle = (float(x) + 0.5) * u_gsGrid_cell;
      angle -= TAU * floor(angle / TAU + 0.5);
      vec4 air = u_gsTip_air > 0.0 ? airAt(r, angle)
        : vec4(u_gsGas_feed * pow(SOUND / u_gsTip_sound, 2.0) * exp(0.7 * u_gsEdge_stirred * boils(r * angle) - 0.5 * (u_gsEdge_neck - 1.0) * pow(r * angle / u_gsTip_sound, 2.0)), -u_gsTip_sound, r - circular(r), u_gsTip_sound * u_gsTip_sound);
      if (air.x > 2.0 * NOTHING) return air;
      vec4 first = texelFetch(u_gsGasMap, ivec3(x, 0, 0), 0);
      first.y = max(first.y, 0.0);
      return first;
    }
    return texelFetch(u_gsGasMap, ivec3(x, row, 0), 0);
  }

  // A slope between two, van Leer's monotonized: round a ring as steep as it may be, which keeps a falling stream's sides over two cells;
  // across the rings less, or a thread that crosses them slowly breaks into a bead a ring
  vec4 heldBy (vec4 a, vec4 b, float steep) { return mix(vec4(0.0), sign(a) * min(0.5 * abs(a + b), steep * min(abs(a), abs(b))), greaterThan(a * b, vec4(0.0))); }
  vec4 held (vec4 a, vec4 b) { return heldBy(a, b, 2.0); }

  // A cell half a step on, with its slopes outward and round, a cell each
  struct Cell { vec4 gas, outward, round_; };
  Cell ahead (int x, int row) {
    vec4 own = cell(x, row), back = cell(x - 1, row), fore = cell(x + 1, row), inner = cell(x, row + 1), outer = cell(x, row - 1);
    Cell c;
    c.outward = heldBy(own - inner, outer - own, 1.2);
    c.round_ = held(own - back, fore - own);
    // By the edge of nothing a slope is no gas's
    float thin = min(min(min(back.x, fore.x), min(inner.x, outer.x)), own.x);
    if (thin < 3.0 * NOTHING) c.outward = c.round_ = vec4(0.0);
    // The star's air is told, not stepped
    if (u_gsTip_air > 0.0 && row < NECK_RINGS) {
      c.outward = vec4(0.0);
      c.gas = own;
      return c;
    }
    float r = ringAt(float(row) + 0.5), orbit = circular(r), side = r * u_gsGrid_cell;
    float steeper = (circular(1.001 * r) - circular(0.999 * r)) / (0.002 * r);
    vec4 along = c.outward / side, about = c.round_ / side;
    vec2 pull = tide(r, (float(x) + 0.5) * u_gsGrid_cell);
    float spread = along.y + own.y / r + about.z;
    vec4 rate = -own.y * along - own.z * about;
    rate.x -= own.x * spread;
    rate.y += (2.0 * orbit * own.z + own.z * own.z) / r + pull.x - (along.x * own.w + own.x * along.w) / own.x;
    rate.z += pull.y - own.y * (steeper + orbit / r) - own.z * own.y / r - (about.x * own.w + own.x * about.w) / own.x;
    rate.w -= (GAMMA - 1.0) * own.w * spread;
    c.gas = own + 0.5 * u_gsPair_step * rate;
    c.gas.xw = max(c.gas.xw, 0.3 * own.xw);
    return c;
  }
  vec4 face (vec4 at, vec4 middle) { at.xw = max(at.xw, 0.1 * middle.xw); return at; }

  // What passes a face between two gases (HLLC): mass, the push along, the energy without that of the speed across; and which side it comes from
  vec4 passes (float overA, float speedA, float heatA, float overB, float speedB, float heatB) {
    float pushA = overA * heatA, pushB = overB * heatB, soundA = sqrt(GAMMA * heatA), soundB = sqrt(GAMMA * heatB);
    float slow = min(speedA - soundA, speedB - soundB), fast = max(speedA + soundA, speedB + soundB);
    float energyA = pushA / (GAMMA - 1.0) + 0.5 * overA * speedA * speedA, energyB = pushB / (GAMMA - 1.0) + 0.5 * overB * speedB * speedB;
    float massA = overA * (slow - speedA), massB = overB * (fast - speedB);
    float meet = (pushB - pushA + massA * speedA - massB * speedB) / (massA - massB);
    bool fromA = meet >= 0.0;
    float over = fromA ? overA : overB, speed = fromA ? speedA : speedB, push = fromA ? pushA : pushB, energy = fromA ? energyA : energyB;
    float edge = fromA ? slow : fast, mass = fromA ? massA : massB;
    vec3 flow = vec3(over * speed, over * speed * speed + push, (energy + push) * speed);
    if (fromA ? edge < 0.0 : edge > 0.0) {
      float squeezed = mass / (edge - meet);
      flow += edge * (squeezed * vec3(1.0, meet, energy / over + (meet - speed) * (meet + push / mass)) - vec3(over, over * speed, energy));
    }
    return vec4(flow, fromA ? 1.0 : -1.0);
  }

  void main () {
    int x = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
    // Up to the first point it is the star's air. (Solved there too, it slips aside: it thins by e in less than a cell)
    if (u_gsTip_air > 0.0 && row < NECK_RINGS) {
      float angle = (float(x) + 0.5) * u_gsGrid_cell;
      // (by its inner edge, so that the last of it is the first point's)
      gas = airAt(ringAt(float(row) + 1.0), angle - TAU * floor(angle / TAU + 0.5));
      if (gas.x < 2.0 * NOTHING) gas = vec4(NOTHING, 0.0, 0.0, COLDEST);
      return;
    }
    Cell own = ahead(x, row), back = ahead(x - 1, row), fore = ahead(x + 1, row), inner = ahead(x, row + 1), outer = ahead(x, row - 1);
    vec4 was = cell(x, row);
    float r = ringAt(float(row) + 0.5), low = ringAt(float(row) + 1.0), high = ringAt(float(row)), orbit = circular(r);
    float room = 0.5 * (high * high - low * low), side = r * u_gsGrid_cell;
    // Mass, its push outward, its turning about the body, its energy as its own circular orbit has it
    vec4 holds = was.x * vec4(1.0, was.y, (orbit + was.z) * r, was.w / (GAMMA - 1.0) + 0.5 * (was.y * was.y + was.z * was.z));
    vec4 gains = vec4(0.0);
    // Through its two rings' edges
    for (int k = 0; k < 2; k++) {
      float at = k == 0 ? low : high, ours = circular(at);
      Cell a = own, b = own;
      if (k == 0) a = inner; else b = outer;
      vec4 in_ = face(a.gas + 0.5 * a.outward, a.gas), out_ = face(b.gas - 0.5 * b.outward, b.gas);
      vec4 flow = passes(in_.x, in_.y, in_.w, out_.x, out_.y, out_.w);
      float turns = ours + (flow.w > 0.0 ? in_.z : out_.z), across = turns - orbit * at / r;
      // The drag of ring on ring, no more of it than a step can hold
      float near = ringAt(float(row - k) + 1.5), far = ringAt(float(row - k) + 0.5);
      float shear = ((circular(far) + b.gas.z) / far - (circular(near) + a.gas.z) / near) / (far - near);
      float cellSide = at * u_gsGrid_cell;
      float thick = min(u_gsPair_drag * 0.5 * (a.gas.w + b.gas.w) * at / ours, 0.2 * cellSide * cellSide / u_gsPair_step);
      // Past the last ring there is nothing to pull at it
      float drags = k == 0 && float(row) + 1.0 >= u_gsGrid_rings ? 0.0 : thick * 0.5 * (a.gas.x + b.gas.x) * at * shear;
      vec4 through = vec4(flow.xy, flow.x * at * turns - at * drags, flow.z + 0.5 * flow.x * across * across - drags * across);
      gains += (k == 0 ? 1.0 : -1.0) * at / room * through;
    }
    // Through its two sides
    for (int k = 0; k < 2; k++) {
      Cell a = own, b = own;
      if (k == 0) a = back; else b = fore;
      vec4 in_ = face(a.gas + 0.5 * a.round_, a.gas), out_ = face(b.gas - 0.5 * b.round_, b.gas);
      vec4 flow = passes(in_.x, in_.z, in_.w, out_.x, out_.z, out_.w);
      float outward = flow.w > 0.0 ? in_.y : out_.y;
      gains += (k == 0 ? 1.0 : -1.0) / side * vec4(flow.x, flow.x * outward, r * (flow.y + flow.x * orbit), flow.z + 0.5 * flow.x * outward * outward);
    }
    // The pulls and the turning, by the gas in the middle of the step
    vec4 mid = own.gas;
    vec2 pull = tide(r, (float(x) + 0.5) * u_gsGrid_cell);
    // The eddies live on the shear of gas that goes round: what falls past is gone before any has grown
    if (u_gsEdge_stirred > 0.0) pull += exp(-30.0 * dot(mid.yz, mid.yz) / (orbit * orbit)) * 2.0 * u_gsEdge_stirred * sqrt(u_gsPair_drag * mid.w) * orbit / r * stirs(float(row) + 0.5, (float(x) + 0.5) * u_gsGrid_cell);
    gains.y += mid.x * ((2.0 * orbit * mid.z + mid.z * mid.z) / r + pull.x) + mid.x * mid.w * (high - low) / room;
    gains.z += mid.x * r * pull.y;
    gains.w += mid.x * dot(mid.yz, pull);
    holds += u_gsPair_step * gains;

    if (!(holds.x > 1.5 * NOTHING)) {
      gas = vec4(NOTHING, 0.0, 0.0, COLDEST);
      return;
    }
    gas.x = holds.x;
    gas.yz = vec2(holds.y / holds.x, holds.z / (holds.x * r) - orbit);
    float moving = dot(gas.yz, gas.yz);
    gas.w = (GAMMA - 1.0) * (holds.w / holds.x - 0.5 * moving);
    // Where the heat is less than the last digits of the motion's energy it is what the squeeze alone makes of it, and no shock
    // makes more than the motion holds
    float squeezed = was.w * pow(max(gas.x / was.x, 1e-3), GAMMA - 1.0);
    if (gas.w < 1.3e-4 * moving) gas.w = squeezed;
    gas.w = min(gas.w, max(squeezed, 0.23 * moving + 4.0 * was.w));
    float most = ${float(FASTEST)} * side / u_gsPair_step;
    gas.yz = clamp(gas.yz, -most, most);
    gas.w = clamp(gas.w, COLDEST, 0.1 * most * most);
    // The light it gives off over the step, down to the heat the star's own light keeps it at: that of its face by the first point, less as the
    // star fills less of the sky
    vec2 there = r * vec2(cos((float(x) + 0.5) * u_gsGrid_cell), sin((float(x) + 0.5) * u_gsGrid_cell)) - vec2(1.0, 0.0);
    float ball = 1.0 - u_gsGrid_first / (u_gsTip_air > 0.0 ? ${float(NECK)} : 1.0), sky = 1.0 - sqrt(max(1.0 - ball * ball / dot(there, there), 0.0));
    float least = max(COLDEST, u_gsTip_sound * u_gsTip_sound * sqrt(sqrt(sky)));
    float leaves = (GAMMA - 1.0) * radiates(gas.x, 1.0) / gas.x * u_gsPair_step;
    float had = gas.w + leaves * least * least * least * least, heat = gas.w;
    for (int k = 0; k < 12; k++) {
      float cube = heat * heat * heat;
      heat = max(heat - (heat + leaves * cube * heat - had) / (1.0 + 4.0 * leaves * cube), 0.5 * least);
    }
    gas.w = max(heat, least);
  }
`

export const gasTurnFragment = `${HEAD}
  layout(location = 0) out vec4 gas;
${PLACES}
  vec4 cell (int x, int row) {
    int round_ = int(u_gsGrid_round);
    return texelFetch(u_gsGasMap, ivec3(x < 0 ? x + round_ : x >= round_ ? x - round_ : x, row, 0), 0);
  }
  // A slope between two, van Leer's monotonized: round a ring as steep as it may be, which keeps a falling stream's sides over two cells;
  // across the rings less, or a thread that crosses them slowly breaks into a bead a ring
  vec4 heldBy (vec4 a, vec4 b, float steep) { return mix(vec4(0.0), sign(a) * min(0.5 * abs(a + b), steep * min(abs(a), abs(b))), greaterThan(a * b, vec4(0.0))); }
  vec4 held (vec4 a, vec4 b) { return heldBy(a, b, 2.0); }
  void main () {
    int x = int(gl_FragCoord.x), row = int(gl_FragCoord.y);
    float r = ringAt(float(row) + 0.5), goes = (circular(r) - r) / r * u_gsPair_step / u_gsGrid_cell;
    float whole = floor(goes), rest = goes - whole;
    x -= int(whole);
    vec4 a = cell(x - 2, row), b = cell(x - 1, row), c = cell(x, row), d = cell(x + 1, row);
    vec4 comes = b + 0.5 * (1.0 - rest) * held(b - a, c - b), stays = c - 0.5 * rest * held(c - b, d - c);
    float came = rest * comes.x, stayed = (1.0 - rest) * stays.x;
    gas = vec4(came + stayed, (came * comes.yzw + stayed * stays.yzw) / (came + stayed));
  }
`

// A place of a grid read between its cells, each by the gas it holds
const BETWEEN = `  vec4 whole_ (ivec2 at, ivec2 size) {
    return texelFetch(u_gsGasMap, ivec3((at.x + size.x) % size.x, clamp(at.y, 0, size.y - 1), 0), 0);
  }
  vec4 between (vec2 at, ivec2 size) {
    at -= 0.5;
    ivec2 from = ivec2(floor(at));
    vec2 on = at - vec2(from);
    vec4 a = whole_(from, size), b = whole_(from + ivec2(1, 0), size), c = whole_(from + ivec2(0, 1), size), d = whole_(from + ivec2(1), size);
    vec4 share = vec4((1.0 - on.x) * (1.0 - on.y) * a.x, on.x * (1.0 - on.y) * b.x, (1.0 - on.x) * on.y * c.x, on.x * on.y * d.x);
    float over = share.x + share.y + share.z + share.w;
    return vec4(over, (share.x * a.yzw + share.y * b.yzw + share.z * c.yzw + share.w * d.yzw) / over);
  }
`

export const gasFinerFragment = `${HEAD}
  layout(location = 0) out vec4 gas;
${BETWEEN}
  // Onto a grid of twice the cells, whose rows the numbers are the coarser one's
  void main () { gas = between(0.5 * (gl_FragCoord.xy - vec2(0.0, u_gsTip_out)), ivec2(int(u_gsGrid_round), int(u_gsGrid_rings))); }
`

// What the march reads, on the finest grid whatever the gas is stepped on, two layers: the depth and the light of a place over the
// rim's, both as logarithms, its height over its radius, which follows its heat by a swing's time, and its light by the plane it covers, whose coarse levels tell how the gas about a place glows; and its speeds outward and round as one who does not turn sees them, and
// of what falls from the star the time since it left and 20 times how far aside of the line between the two it did
export const gasLookFragment = `${HEAD}
  layout(location = 0) out vec4 body;
  layout(location = 1) out vec4 moves;
${PLACES}${RADIATES}${BETWEEN}
  void main () {
    vec2 finer = vec2(${GAS_ROUND}.0 / u_gsGrid_round);
    float row = (gl_FragCoord.y - u_gsTip_out) / finer.y, angle = gl_FragCoord.x * TAU / ${GAS_ROUND}.0;
    vec4 gas = between(vec2(gl_FragCoord.x / finer.x, row), ivec2(int(u_gsGrid_round), int(u_gsGrid_rings)));
    float r = ringAt(row);
    vec2 to = r * vec2(cos(angle), sin(angle)) - vec2(1.0, 0.0);
    float away = dot(to, to);
    // Both bodies draw it down to the plane
    float down = (1.0 - u_gsPair_share) / (r * r * r) + u_gsPair_share / (away * sqrt(away));
    float over = row > u_gsGrid_rings ? NOTHING : gas.x, high = sqrt(gas.w / down) / r, heavy = 0.0, thick = 0.0, few = 0.0;
    // Light that has to find its way out of a depth comes out as far aside as the gas is high, and as far it holds its height up
    ivec2 size = ivec2(int(u_gsGrid_round), int(u_gsGrid_rings)), here = ivec2(floor(vec2(gl_FragCoord.x / finer.x, row)));
    float wide = clamp(0.6 * high / u_gsGrid_cell, 1.4, 2.2), light = 0.0, sum = 0.0;
    for (int i = -4; i <= 4; i++) for (int j = -4; j <= 4; j++) {
      vec4 beside = whole_(here + ivec2(i, j), size);
      float share = exp(-0.5 * float(i * i + j * j) / (wide * wide));
      light += share * radiates(beside.x, beside.w);
      heavy += share * beside.x;
      // (its depth over a cell's own blur, or an edge that crosses the rings aslant is a stair)
      float close = exp(-0.7 * float(i * i + j * j));
      thick += close * beside.x;
      few += close;
      sum += share;
    }
    // It rises to the height its heat holds up, and sinks to it, no faster than the pull across the plane lets it: what it stands at is what the
    // last radian of that swing gave it, on the way it came
    float square = 0.0, told = 0.0;
    vec2 at = vec2(gl_FragCoord.x / finer.x, row);
    vec4 there = gas;
    for (int k = 0; k < 48; k++) {
      float far = ringAt(at.y), turned = at.x * u_gsGrid_cell;
      vec2 off = far * vec2(cos(turned), sin(turned)) - vec2(1.0, 0.0);
      float near = dot(off, off), pulls = (1.0 - u_gsPair_share) / (far * far * far) + u_gsPair_share / (near * sqrt(near));
      float share = exp(-0.06 * float(k));
      square += share * there.w / pulls;
      told += share;
      at -= vec2(circular(far) + there.z - far, -there.y) * 0.06 / (sqrt(pulls) * far * u_gsGrid_cell);
      if (at.y < 0.0 || at.y > u_gsGrid_rings) break;
      there = between(vec2(mod(at.x, u_gsGrid_round), at.y), size);
      if (there.x < 4.0 * NOTHING) break;
    }
    // When what falls here left the star, and how far aside of the line between the two: followed back up the stream
    vec2 left = vec2(0.0);
    if (u_gsTip_air > 0.0 && gas.y < 0.0 && gas.y * gas.y > 0.02 * circular(r) * circular(r) && gas.x > 4.0 * NOTHING) {
      float since = 0.0;
      at = vec2(gl_FragCoord.x / finer.x, row);
      there = gas;
      for (int k = 0; k < 90; k++) {
        float far = ringAt(at.y);
        vec2 goes = vec2(circular(far) + there.z - far, there.y);
        float step_ = 1.2 * far * u_gsGrid_cell / max(length(goes), 0.5 * u_gsTip_sound);
        vec2 was = at;
        at -= vec2(goes.x, -goes.y) * step_ / (far * u_gsGrid_cell);
        if (at.y < float(NECK_RINGS)) {
          float part = (was.y - float(NECK_RINGS)) / max(was.y - at.y, 1e-4);
          at = mix(was, at, part);
          since += part * step_;
          left = vec2(since, 20.0 * ringAt(at.y) * sin(at.x * u_gsGrid_cell));
          break;
        }
        since += step_;
        there = between(vec2(mod(at.x, u_gsGrid_round), at.y), size);
        if (there.x < 4.0 * NOTHING) break;
      }
    }
    if (row <= u_gsGrid_rings) over = thick / few;
    body = vec4(log2(u_gsGas_deep * over), log2(max(light / sum / u_gsGas_rim, 1e-12)), heavy > 1.02 * NOTHING * sum ? sqrt(square / told) / r : 0.0, min(light / sum / u_gsGas_rim * r * r, 60000.0));
    moves = vec4(gas.y, circular(r) + gas.z, left);
  }
`

export const GAS_LOOK_GLSL = `  // The gas over a place of the pair's plane, ${GAS_RINGS} rings from the grid's edge in, each e^-cell of the last: its depth and its light as
  // logarithms, its height over its radius
  uniform highp sampler2DArray u_dnGasMap;
  vec2 gasPlace (vec2 p) { return vec2(atan(p.y, p.x) / TAU, log(${float(NECK)} * u_dnPair_first / max(length(p), 1e-4)) * ${float(GAS_ROUND / GAS_RINGS)} / TAU); }
`
