// The step's random numbers, joined by field_step.ts: a number drawn from a word, a particle's sequence in a step
// (chance, seeded in main from its number, the step's and the scene's seed) and its own numbers, the same in every
// step, each from a word of its own. One seed and one sequence of steps give the same field on one machine

// A stream of the step's random numbers. The word it is drawn from (drawn) is of * times + plus, "of" a particle's
// number or a word; for a stream drawn anew with a second number "by" (a step's, a pass's, the scene's seed), (of *
// times) ^ (by * mix + plus). Words of 32 bits that wrap
export interface Stream {
  readonly decides: string
  readonly times: number
  readonly plus: number
}
export interface StreamBy extends Stream {
  readonly mix: number
}

// Every stream of the step, and of the main thread's mirrors of it, by what its numbers decide: the only place a
// stream's constants are written. The step's GLSL (here, field_step.ts, step_space_past.ts, step_birth.ts,
// step_claim.ts, step_shape.ts) interpolates them, and the main thread (field_feedback.ts, newborn_fall.ts,
// newborn_swirl.ts, orbit_age.ts) and the model of the step (scripts/laws/step_model.mjs) read them here. A stream that
// draws a new decision takes a row of its own, its pair of times and plus not another's, so no two decisions draw the
// same numbers. share alone has another's, next's: the two meet where a sequence's word is the particle's number, so no
// sequence starts from that bare number. A constant changed redraws its decision for every seed
export const STREAMS = {
  // u_tick's and u_redrawFrom's seed: times the golden ratio's word (stepOnce of field_feedback.ts)
  seed: { decides: 'the scene\'s seed in the numbers of the steps and passes', times: 2654435761, plus: 0 },
  // Of a particle's number, by the step's (main, and each past step of a draw in step_space_past.ts); on the main
  // thread of a newborn's number plus one, by the scene's seed
  chance: { decides: 'where a particle\'s sequence of chances starts in a step', times: 2654435761, mix: 2246822519, plus: 3266489917 },
  // Of the word before (nextOf)
  next: { decides: 'the next word of a sequence of chances', times: 747796405, plus: 2891336453 },
  // Of a particle's number, the same in every step
  light: { decides: 'its own light (Light Spread)', times: 2654435761, plus: 2654435769 },
  width: { decides: 'its own width (Size Spread)', times: 3266489917, plus: 668265263 },
  pulse: { decides: 'its own pace of pulsing (Pulse)', times: 1103515245, plus: 12345 },
  share: { decides: 'the share seen through the lens past which it goes behind the holes', times: 747796405, plus: 2891336453 },
  orbit: { decides: 'whether it is matter in orbit (below Orbit Birth)', times: 2246822519, plus: 374761393 },
  second: { decides: 'whether matter in orbit orbits the second hole (below Around Second)', times: 1597334677, plus: 2654435769 },
  birth: { decides: 'where among the past\'s steps it is born in orbit (orbitWaits in step_birth.ts)', times: 3812015801, plus: 1500450271 },
  sheet: { decides: 'whether it lives on the sheet (below Particles on Sheet)', times: 2166136261, plus: 16777619 },
  // Of its number, by the pass (redrawStep in step_birth.ts)
  redraw: { decides: 'the step of a pass a particle of the stream\'s past is born in', times: 3812015801, mix: 2246822519, plus: 1500450271 },
  // Of its number, by the tearing's own number (s_burstSeed)
  burst: { decides: 'whether a particle is torn from a star this step (Burst)', times: 2891336453, mix: 747796405, plus: 1013904223 },
  // Of its number (step_claim.ts)
  claim: { decides: 'where a particle stands within its spot\'s count of a shape', times: 2654435761, plus: 40503 },
  // Of its number (stepShape in step_shape.ts)
  shuffle: { decides: 'how far a shape\'s particle is moved along the curve in B (Shuffle)', times: 3812015801, plus: 1759714725 },
  scatter: { decides: 'a shape\'s particle\'s sequence: its place in its cell, its scatter and its stir', times: 1597334677, plus: 3266489917 },
  // Of the slot's number plus one, by the scene's seed, its class added to plus (aged and kerrPlaced in orbit_age.ts)
  placed: { decides: 'the sequence of a birth in orbit or on the sheet placed on the main thread', times: 3266489917, mix: 668265263, plus: 374761393 }
} as const satisfies Record<string, Stream | StreamBy>

// The words as the card makes them
export const streamWord = (stream: Stream, of: number) => (Math.imul(of, stream.times) + stream.plus) >>> 0
export const streamWordBy = (stream: StreamBy, of: number, by: number) =>
  (Math.imul(of, stream.times) ^ (Math.imul(by, stream.mix) + stream.plus)) >>> 0

// The same as GLSL text; "of" and "by" are uint expressions
export const streamGlsl = (stream: Stream, of = 'uint(gl_VertexID)') => `${of} * ${stream.times}u + ${stream.plus}u`
export const streamGlslBy = (stream: StreamBy, of: string, by: string) =>
  `(${of} * ${stream.times}u) ^ (${by} * ${stream.mix}u + ${stream.plus}u)`

// Shared by the field's step and the shape's census
export const DRAWN_GLSL = `  // A number in [0, 1) drawn from a word
  float drawn (uint word) {
    word = ((word >> ((word >> 28u) + 4u)) ^ word) * 277803737u;
    word = (word >> 22u) ^ word;
    return float(word >> 8u) / 16777216.0;
  }
`

const own = (name: string, stream: Stream) => `  // ${stream.decides}
  float ${name} () {
    return drawn(${streamGlsl(stream)});
  }
`

export const CHANCE_GLSL = `  uniform uint u_tick;   // the step's own number, mixed with the scene's seed
  // The sequence's current word: main starts it from the particle's number and u_tick
  uint seed;

  // The next number in [0, 1) of the sequence kept in "word"
  float nextOf (inout uint word) {
    word = ${streamGlsl(STREAMS.next, 'word')};
    return drawn(word);
  }

  // The next number in [0, 1) of this particle in this step
  float chance () {
    return nextOf(seed);
  }

  // Numbers in [0, 1) of this particle alone, the same in every step
${own('ownLight', STREAMS.light)}${own('ownWidth', STREAMS.width)}${own('ownPulse', STREAMS.pulse)}${own('ownShare', STREAMS.share)}${own('ownOrbit', STREAMS.orbit)}${own('ownSecond', STREAMS.second)}${own('ownBirth', STREAMS.birth)}${own('ownSheet', STREAMS.sheet)}`
