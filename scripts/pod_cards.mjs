// The names of cards, as `up --card` asks for them of any provider
const plainCard = name => name.toLowerCase().replace(/[\s_]/g, '')
// Whether a card is the one asked for by a part of its name: `3070` is no 3070 Ti and no laptop's, whose times are their own
export function isCard (card, asked) {
  const [full, part] = [plainCard(card), plainCard(asked)]
  const at = full.indexOf(part)
  return at >= 0 && !/^(ti|super|s$|d$|laptop|mobile|maxq)/.test(full.slice(at + part.length))
}
