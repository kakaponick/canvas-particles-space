// Who rents out the pods: one module each, behind one interface, so pod.mjs knows a machine and not whose it is.
//
//   title, secret, console        its name, the word `withsecret` takes for its key, the page a machine is ended on by hand
//   files                         the scripts it alone sends into a pod
//   guarded                       true where nothing of the provider's ends a machine at its hour: pod_guard.mjs then watches
//   billedAfterMs                 how long after its end a machine's bill is whole
//   hasKey()                      whether the account's key is here
//   offers({ rate, cards, cpus, disk, hours })   what may be rented, the best first; Vast.ai's needs no key, but sees 64 by chance without one
//       each { card, cloud, label, which, sole, stock, rate, hourly, traffic }: `which` is what is refused where it fails,
//       `sole` that it is one machine; `hourly` the dollars of an hour with the disk, `traffic` those set aside for the network
//   request({ name, image, env, cmd, offer, until, dollars, disk, cpus, token })   the order's body, for --dry too
//   order(offer, body)            { id, rate, hourly }; its error says `gone` (another took it), `fatal` (no other offer would
//                                 do) or `unheard` (it may have been taken all the same)
//   find(id), list()              { id, name, until, state, why, runs, dead, web, direct: { host, port } }, one (null: no such)
//                                 or all of this project's
//   drop(id)                      ends it, a machine that is gone already too; throws where it may still stand
//   log(id, 'system' | 'container', tail)   [{ ts, line }], never an error
//   balance(), billed(since)      dollars; a Map of id to { dollars, ms }
//   webOf(id)                     where the pod's port 8080 is, where that is known before it runs, else null
//   isGone(pod)                   whether a pod that does not answer has ended, asked without the key
import { runpod } from './pod_runpod.mjs'
import { vast } from './pod_vast.mjs'

export const PROVIDERS = { vast, runpod }
export const USUAL = 'vast'
// Of a pod's record or a yes; one written before there were two names none, and is Runpod's
export const nameOf = record => record ? record.provider ?? 'runpod' : USUAL
export const providerOf = record => PROVIDERS[nameOf(record)]
export const webOf = pod => pod.web ?? providerOf(pod).webOf(pod.id)
