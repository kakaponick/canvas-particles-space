// A program's key: a hash of what the driver links it from, its shaders' texts in the order they were attached and
// what was set on it before (its attributes' places, what a transform feedback keeps). The same in the lab's page
// (shaders.js) and in Node (scripts/land_owes.mjs), so a program built at one commit is known at another
export function programKey (texts, set) {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  const all = JSON.stringify([texts, set])
  for (let i = 0; i < all.length; i++) {
    const code = all.charCodeAt(i)
    a = Math.imul(a ^ code, 2654435761)
    b = Math.imul(b ^ code, 1597334677)
  }
  return `${(a >>> 0).toString(16).padStart(8, '0')}${(b >>> 0).toString(16).padStart(8, '0')}${all.length.toString(16)}`
}
