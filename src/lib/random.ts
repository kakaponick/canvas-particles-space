// A seeded random generator (mulberry32). A scene has one per subsystem, seeded from its seed and the subsystem's name
// (createStreams): one seed gives the same field frame for frame, and how many numbers a subsystem draws moves no
// other's. The page takes a new seed each load, a film the one it names.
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

// murmur3's 32-bit finaliser: one to one, each bit of the result hanging on every bit of `word`
function mixed (word: number): number {
  word ^= word >>> 16
  word = Math.imul(word, 0x85ebca6b)
  word ^= word >>> 13
  word = Math.imul(word, 0xc2b2ae35)
  return (word ^ (word >>> 16)) | 0
}

// FNV-1a over the name's characters
function nameWord (name: string): number {
  let word = 0x811c9dc5
  for (let i = 0; i < name.length; i++) word = Math.imul(word ^ name.charCodeAt(i), 0x01000193)
  return word | 0
}

// Where the generator of the subsystem `name` starts for `seed`. The mix is one to one, so each name starts at its own
// state; mulberry32's state walks by a constant, so two subsystems draw overlapping numbers only where one's state lies
// within the other's n draws, some n / 2^32
export function streamSeed (seed: number, name: string): number {
  return mixed((seed | 0) ^ mixed(nameWord(name)))
}

export function createStreams<Name extends string> (seed: number, names: readonly Name[]): Record<Name, Random> {
  const streams = {} as Record<Name, Random>
  for (const name of names) streams[name] = createRandom(streamSeed(seed, name))
  return streams
}

export function seedStreams (streams: Record<string, Random>, seed: number) {
  for (const name of Object.keys(streams)) seedRandom(streams[name], streamSeed(seed, name))
}
