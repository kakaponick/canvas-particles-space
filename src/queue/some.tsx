import { count } from './facts'
import { usePage } from './live'
import { Button } from './ui/button'

const MORE = 30
// A list by its first few, and the one way to have more of it. `size`: how many of what is counted a line holds
export function useSome<T> (id: string, all: T[], first: number, words: [string, string, string], size: (one: T) => number = () => 1) {
  const { kept } = usePage()
  const have = Math.max(first, kept.shown(id))
  // A lone one over the count is shown, not counted
  const cut = all.length <= have + 1 ? all.length : have
  const rest = all.length - cut
  const more = rest > 0 || cut > first + 1
    ? <Button variant="ghost" className="-ml-2 self-start text-muted-foreground" onClick={() => kept.show(id, rest > 0 ? cut + MORE : 0)}>{rest <= 0 ? 'Свернуть' : `Ещё ${count(all.slice(cut).reduce((sum, one) => sum + size(one), 0), ...words)}`}</Button>
    : null
  return { some: all.slice(0, cut), more }
}
