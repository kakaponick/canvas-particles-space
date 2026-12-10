// The step's random numbers (field_step.ts joins them): a number drawn from a word, the sequence a particle
// draws from in a step (chance, seeded in main from the particle's number, the step's and the scene's seed),
// and the numbers that are a particle's own, the same in every step, each from a word of its own. One seed
// and one sequence of steps give the same field on one machine

// A number in [0, 1) drawn from a word, one text for the field's step and the census
export const DRAWN_GLSL = `  // A number in [0, 1) drawn from a word
  float drawn (uint word) {
    word = ((word >> ((word >> 28u) + 4u)) ^ word) * 277803737u;
    word = (word >> 22u) ^ word;
    return float(word >> 8u) / 16777216.0;
  }
`

// The sequence of this particle in this step, and the numbers that are its own
export const CHANCE_GLSL = `  uniform uint u_tick;   // the step's own number, mixed with the scene's seed
  // Where this particle's sequence stands in this step: main starts it from the particle's number and u_tick
  uint seed;

  // The next number in [0, 1) of the sequence kept in "word"
  float nextOf (inout uint word) {
    word = word * 747796405u + 2891336453u;
    return drawn(word);
  }

  // The next number in [0, 1) of this particle in this step
  float chance () {
    return nextOf(seed);
  }

  // Numbers in [0, 1) of this particle alone, the same in every step, each from a word of its own: its own
  // light (Light Spread), its own width (Size Spread) and its own pace of pulsing (Pulse)
  float ownLight () {
    return drawn(uint(gl_VertexID) * 2654435761u + 2654435769u);
  }
  float ownWidth () {
    return drawn(uint(gl_VertexID) * 3266489917u + 668265263u);
  }
  float ownPulse () {
    return drawn(uint(gl_VertexID) * 1103515245u + 12345u);
  }

  // A number in [0, 1) of this particle alone, the same in every step: the share seen through the lens
  // past which it goes behind the holes, so in the band behind them the field thins from one layer into
  // the other and no particle flickers between the two
  float ownShare () {
    return drawn(uint(gl_VertexID) * 747796405u + 2891336453u);
  }
  // A number in [0, 1) of this particle alone, the same in every step: below Orbit Birth it is matter in
  // orbit, and among that below Around Second it orbits the second hole
  float ownOrbit () {
    return drawn(uint(gl_VertexID) * 2246822519u + 374761393u);
  }
  float ownSecond () {
    return drawn(uint(gl_VertexID) * 1597334677u + 2654435769u);
  }
  // A number in [0, 1) of this particle alone, the same in every step: where among the past's steps it is
  // born in orbit (orbitWaits in step_birth.ts)
  float ownBirth () {
    return drawn(uint(gl_VertexID) * 3812015801u + 1500450271u);
  }
  // A number in [0, 1) of this particle alone, the same in every step: below Particles on Sheet it lives on
  // the sheet
  float ownSheet () {
    return drawn(uint(gl_VertexID) * 2166136261u + 16777619u);
  }
`
