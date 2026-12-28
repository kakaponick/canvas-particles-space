// What Runpod itself took for the pods, for the queue's page (queue.mjs): dollars by pod and by day of Moscow, and what is
// left on the account. The machine's queue (`q`, its page at 4788) asks the account while somebody looks and holds the
// key; it is asked for its answer, so this process needs none. Where it is not there, the page reckons a pod by its rate.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { LOGS } from './turn.mjs'

const QUEUE = `http://127.0.0.1:${process.env.Q_PORT ?? 4788}`
const ASK_MS = 60e3
// The account keeps thirty days: what it said of a day stands here for good
const WHOLE_MS = 28 * 24 * 3600e3
const FILE = path.join(LOGS, 'pods_bill.json')
// A balance nobody confirmed for so long says nothing of now
const OLD_MS = 15 * 60e3

const kept = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return {} } }
// `days`: by day, by the pod's id, its dollars. `at` changes with them
const bill = { at: 0, days: null, balance: null, heard: 0 }
let asked = 0
let stamp = ''

const get = async route => {
  const answer = await fetch(QUEUE + route, { signal: AbortSignal.timeout(10e3) })
  if (!answer.ok) throw new Error(`${answer.status} ${route}`)
  return answer.json()
}
async function ask () {
  // This question makes it ask the account; of the past it is to tell nothing
  const now = await get(`/pods?after=${Number(stamp.split(' ')[1]) || 0}`)
  bill.balance = now.balance
  bill.heard = now.at
  if (!now.billed || now.stamp === stamp) return
  const days = Object.fromEntries((await get('/days')).filter(one => one.pods).map(({ day, pods }) => [day, Object.fromEntries(pods.pods.map(pod => [pod.id, pod.usd]))]))
  stamp = now.stamp
  // Its oldest day is cut by the hour it is asked at
  const whole = Object.entries(days).filter(([day]) => !bill.days[day] || Date.parse(day) > Date.now() - WHOLE_MS)
  const all = { ...bill.days, ...Object.fromEntries(whole) }
  if (JSON.stringify(all) === JSON.stringify(bill.days)) return
  bill.days = all
  bill.at++
  const passing = `${FILE}.${process.pid}`
  fs.writeFileSync(passing, JSON.stringify(all))
  fs.renameSync(passing, FILE)
}
// What is known at this moment; the next answer is on its way
export function billNow () {
  bill.days ??= kept()
  if (Date.now() - asked > ASK_MS) {
    asked = Date.now()
    ask().catch(() => { /* the queue of the machine is not there, or starts */ })
  }
  return { at: bill.at, days: bill.days, balance: Date.now() - bill.heard < OLD_MS ? bill.balance : null }
}
// All a pod was billed, over its days; nothing where the bill has not got it
let sums = { days: null, of: new Map() }
export function billedOf (id) {
  const { days } = billNow()
  if (sums.days !== days) {
    sums = { days, of: new Map() }
    for (const pods of Object.values(days)) for (const [pod, usd] of Object.entries(pods)) sums.of.set(pod, (sums.of.get(pod) ?? 0) + usd)
  }
  return sums.of.get(id)
}
