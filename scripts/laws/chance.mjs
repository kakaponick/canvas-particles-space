// A count law's chance: how often two readings of one field read past the law's bar.
//
// A law of a field reads two fields' counts bin by bin over groups of bins (by distance, by speed, by the way it
// goes) and holds their widest gap under a bar in standard deviations of the two counts' noise, |a - b| / √(a + b).
// Over some fifty bins a bar of 3.5 is read past by chance far more often than one bin's 4.7e-4: 1.0 to 1.9% of the
// draws a scene at six seeds (E62, 13.12.2026). The chance here is read on the law's own bodies:
// - where the law reads the same bodies twice (before and after a carry, placed and carried through their past),
//   each body's two readings swapped at even odds, which keeps what a body's two readings share: unswapped, a pool
//   of the model's own bodies read its own noise as a drift, 4.4% past 3.5 where swapped it read 0.8% (E62);
// - where it reads two fields of bodies of their own, the bodies of both dealt again into two of their sizes.
// Each draw is read as the law reads its field, and the share of draws whose widest gap reaches the bar is the
// chance that a field that is the one it is held against breaks the law. A law of several scenes breaks by chance
// at about the sum of its scenes' shares.
//
// A body's reading is a row of bytes, its bin in each group, NONE where it counts in none of a group's bins.
//
//   SPACE_LAW_CHANCE=100000 node scripts/laws.mjs --fresh <words>
//
// runs the laws the words name with each reading of a field followed by the share of that many draws that read
// past its bar (the laws of birth.mjs that read a field through fieldBar). Run it before a new law of a field is
// written, and give the law the bar and the bodies that bring its chance under once in 1 000 a law. The words name
// one phrase: laws of several are read by a run a phrase, side by side. A law over parts reads its chance where it
// joins them, in one process, minutes a reading of 10 000 bodies.

export const NONE = 255

// A generator of 32-bit words from a seed (mulberry32): the draws of one seed are the same at every run
function wordsOf (seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let z = state
    z = Math.imul(z ^ (z >>> 15), z | 1)
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61)
    return (z ^ (z >>> 14)) >>> 0
  }
}

// The counts of each group's bins over a field's rows, a list a group
export function countsOf (bins, sizes) {
  const counts = sizes.map(size => new Array(size).fill(0))
  for (let o = 0; o < bins.length; o += sizes.length) {
    for (let g = 0; g < sizes.length; g++) if (bins[o + g] !== NONE) counts[g][bins[o + g]]++
  }
  return counts
}

// Rows of several fields one after another
export function joinBins (list) {
  const joined = new Uint8Array(list.reduce((sum, bins) => sum + bins.length, 0))
  let at = 0
  for (const bins of list) {
    joined.set(bins, at)
    at += bins.length
  }
  return joined
}

// The share of `draws` draws, swapped (`paired`) or dealt again, whose widest gap reaches each of `bars`
export function chancePast (a, b, sizes, bars, { paired, draws, seed = 1 }) {
  const groups = sizes.length
  const at = []
  let total = 0
  for (const size of sizes) {
    at.push(total)
    total += size
  }
  const rowsA = a.length / groups
  const rowsB = b.length / groups
  const indexOf = (bins, row, g) => bins[row * groups + g] === NONE ? -1 : at[g] + bins[row * groups + g]
  const both = new Float64Array(total)
  for (let row = 0; row < rowsA; row++) for (let g = 0; g < groups; g++) if (indexOf(a, row, g) >= 0) both[indexOf(a, row, g)]++
  for (let row = 0; row < rowsB; row++) for (let g = 0; g < groups; g++) if (indexOf(b, row, g) >= 0) both[indexOf(b, row, g)]++
  const scale = both.map(n => n > 0 ? 1 / Math.sqrt(n) : 0)
  const gap = new Float64Array(total)
  const past = bars.map(() => 0)
  const read = () => {
    let most = 0
    for (let k = 0; k < total; k++) if (scale[k] > 0) most = Math.max(most, Math.abs(gap[k]) * scale[k])
    bars.forEach((bar, i) => { if (most >= bar) past[i]++ })
  }
  const word = wordsOf(seed)
  if (paired) {
    if (rowsA !== rowsB) throw new Error(`a paired reading of ${rowsA} bodies against ${rowsB}`)
    // Each body's moves: +1 at its first reading's bins, -1 at its second's, a group whose bin it keeps left out
    const starts = [0]
    const ks = []
    const vs = []
    for (let row = 0; row < rowsA; row++) {
      for (let g = 0; g < groups; g++) {
        const ka = indexOf(a, row, g)
        const kb = indexOf(b, row, g)
        if (ka === kb) continue
        if (ka >= 0) {
          ks.push(ka)
          vs.push(1)
        }
        if (kb >= 0) {
          ks.push(kb)
          vs.push(-1)
        }
      }
      if (ks.length > starts[starts.length - 1]) starts.push(ks.length)
    }
    const movers = starts.length - 1
    for (let d = 0; d < draws; d++) {
      gap.fill(0)
      let bits = 0
      for (let i = 0; i < movers; i++) {
        if ((i & 31) === 0) bits = word()
        const sign = (bits >>> (i & 31)) & 1 ? 1 : -1
        for (let e = starts[i]; e < starts[i + 1]; e++) gap[ks[e]] += sign * vs[e]
      }
      read()
    }
  } else {
    // Both fields' bodies, dealt again: the first rowsA of a shuffle are the one field, the rest the other
    const rows = rowsA + rowsB
    const index = new Int32Array(rows * groups)
    for (let row = 0; row < rows; row++) {
      for (let g = 0; g < groups; g++) index[row * groups + g] = row < rowsA ? indexOf(a, row, g) : indexOf(b, row - rowsA, g)
    }
    const order = Int32Array.from({ length: rows }, (_, row) => row)
    const dealt = new Float64Array(total)
    for (let d = 0; d < draws; d++) {
      dealt.fill(0)
      for (let i = 0; i < rowsA; i++) {
        const j = i + Math.floor(word() / 4294967296 * (rows - i))
        const row = order[j]
        order[j] = order[i]
        order[i] = row
        for (let g = 0; g < groups; g++) if (index[row * groups + g] >= 0) dealt[index[row * groups + g]]++
      }
      for (let k = 0; k < total; k++) gap[k] = 2 * dealt[k] - both[k]
      read()
    }
  }
  return past.map(count => count / draws)
}

// The share of `draws` draws, each body's two speeds swapped at even odds, in which `least` or more of one field's
// bodies are faster than the other's fastest, read each way (`both`) or the second against the first alone
export function chanceFaster (a, b, least, { draws, both = true, seed = 1 }) {
  if (a.length !== b.length) throw new Error(`a paired reading of ${a.length} bodies against ${b.length}`)
  const word = wordsOf(seed)
  let past = 0
  const one = new Float64Array(a.length)
  const other = new Float64Array(b.length)
  for (let d = 0; d < draws; d++) {
    let bits = 0
    let fastOne = -Infinity
    let fastOther = -Infinity
    for (let i = 0; i < a.length; i++) {
      if ((i & 31) === 0) bits = word()
      const swap = (bits >>> (i & 31)) & 1
      one[i] = swap ? b[i] : a[i]
      other[i] = swap ? a[i] : b[i]
      fastOne = Math.max(fastOne, one[i])
      fastOther = Math.max(fastOther, other[i])
    }
    let overOne = 0
    let overOther = 0
    for (let i = 0; i < a.length; i++) {
      if (other[i] > fastOne) overOne++
      if (one[i] > fastOther) overOther++
    }
    if (overOne >= least || (both && overOther >= least)) past++
  }
  return past / draws
}
