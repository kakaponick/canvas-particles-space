// A seeded random generator (mulberry32). A scene draws from one for each of its subsystems, seeded from the
// scene's seed and the subsystem's name (createStreams), so the same seed gives the same field, frame for
// frame, and how many numbers one subsystem draws moves no other's; the page seeds a scene differently on every
// load, a film with the seed it names.
export interface Random {
  state: number
}

export function createRandom (seed: number): Random {
  return { state: seed | 0 }
}

export function seedRandom (random: Random, seed: number) {
  random.state = seed | 0
}

// A seed for a scene that does not have to repeat
export function randomSeed () {
  return Math.floor(Math.random() * 0x100000000)
}

// The next number in [0, 1)
export function nextRandom (random: Random): number {
  let t = random.state = (random.state + 0x6D2B79F5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// A word of 32 bits each of whose bits hangs on every bit of `word` (murmur3's finaliser, one to one)
function mixed (word: number): number {
  word ^= word >>> 16
  word = Math.imul(word, 0x85ebca6b)
  word ^= word >>> 13
  word = Math.imul(word, 0xc2b2ae35)
  return (word ^ (word >>> 16)) | 0
}

// The word of a name (FNV-1a over its characters)
function nameWord (name: string): number {
  let word = 0x811c9dc5
  for (let i = 0; i < name.length; i++) word = Math.imul(word ^ name.charCodeAt(i), 0x01000193)
  return word | 0
}

// Where the generator of the subsystem `name` starts for the scene's `seed`. For one seed each name starts
// its own state, the mix being one to one; mulberry32's state walks by a constant, so two subsystems draw
// overlapping numbers only where one's state lies within the other's draws of it, some n / 2^32 for n draws
export function streamSeed (seed: number, name: string): number {
  return mixed((seed | 0) ^ mixed(nameWord(name)))
}

// A generator for each name, seeded from `seed` and its name
export function createStreams<Name extends string> (seed: number, names: readonly Name[]): Record<Name, Random> {
  const streams = {} as Record<Name, Random>
  for (const name of names) streams[name] = createRandom(streamSeed(seed, name))
  return streams
}

// Seeds each generator of `streams` anew from `seed` and its name, so every later draw repeats for this seed
export function seedStreams (streams: Record<string, Random>, seed: number) {
  for (const name of Object.keys(streams)) seedRandom(streams[name], streamSeed(seed, name))
}
