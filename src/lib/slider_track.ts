// Where a value sits along the track, as a share of it, and the value at a share; both even at curve 1. A
// curved range that crosses zero keeps zero where an even track has it and spreads each side from there, so
// either way keeps room for the values near zero
export function shareOf (value: number, min: number, max: number, curve: number | 'log') {
  if (curve === 'log') return Math.min(Math.max(Math.log(value / min) / Math.log(max / min), 0), 1)
  const even = Math.min(Math.max((value - min) / (max - min), 0), 1)
  if (curve === 1) return even
  if (min >= 0 || max <= 0) return even ** (1 / curve)
  const zero = -min / (max - min)
  return value >= 0
    ? zero + (1 - zero) * Math.min(value / max, 1) ** (1 / curve)
    : zero - zero * Math.min(value / min, 1) ** (1 / curve)
}
export function valueAtShare (share: number, min: number, max: number, curve: number | 'log') {
  const along = Math.min(Math.max(share, 0), 1)
  // Three figures, as such a value is written
  if (curve === 'log') return Number((min * (max / min) ** along).toPrecision(3))
  if (curve === 1 || min >= 0 || max <= 0) return min + (max - min) * along ** curve
  const zero = -min / (max - min)
  return along >= zero
    ? max * ((along - zero) / (1 - zero)) ** curve
    : min * ((zero - along) / zero) ** curve
}
