// A thread of the audit's (audit.mjs, "10. Every film of films/ plans"): plans films beside the audit's other checks.
// `next` is a counter every such thread takes the list's next film by, so none waits for the audit's own thread, which is
// at work all the while. It answers once, with what is wrong with each film it took.
import { parentPort, workerData } from 'node:worker_threads'

const { bundle, films, next } = workerData
const { planFilm, writeFilm } = await import(bundle)
const wrong = []
for (let at = Atomics.add(next, 0, 1); at < films.length; at = Atomics.add(next, 0, 1)) {
  const { script, film, input } = films[at]
  try {
    planFilm(script ? writeFilm(film, input).film : film)
  } catch (error) {
    wrong.push({ at, message: error.message })
  }
}
parentPort.postMessage(wrong)
