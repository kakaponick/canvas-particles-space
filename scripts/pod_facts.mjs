// What a provider's bill says of the pods, where pod.mjs would else guess. By the account's key, and only read.
import { PROVIDERS, providerOf } from './pod_providers.mjs'
import { lastMoment, rented, settle, yesOf } from './pod_yes.mjs'

// What the bill says of a yes's pods takes the place of what was guessed of them: one that ended by itself told nobody
// when. True where something was settled
export async function settleYes (name, now = Date.now()) {
  const yes = yesOf(name)
  const pods = yes?.pods.filter(pod => pod.billed === undefined && now - lastMoment(name, pod) > providerOf(yes).billedAfterMs) ?? []
  if (pods.length === 0) return false
  const sums = await providerOf(yes).billed(Math.min(...pods.map(pod => pod.created)))
  const known = pods.filter(pod => sums.has(pod.id))
  if (known.length > 0) settle(name, known.map(pod => [pod.id, sums.get(pod.id)]))
  return known.length > 0
}

// One account's bill by the pods' names, for `pod.mjs bill`
export async function billByName (provider, since) {
  const names = new Map()
  const of = new Map(rented().map(pod => [pod.id, pod.name]))
  for (const [id, { dollars, ms }] of await PROVIDERS[provider].billed(since)) {
    const name = of.get(id) ?? null
    const row = names.get(name) ?? { name, pods: 0, dollars: 0, ms: 0 }
    names.set(name, { ...row, pods: row.pods + 1, dollars: row.dollars + dollars, ms: row.ms + ms })
  }
  return [...names.values()].sort((a, b) => b.dollars - a.dollars)
}
