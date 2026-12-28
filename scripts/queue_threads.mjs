// The threads of T3 Code for the queue's page (queue.mjs): which one a session or a worktree is, by its title of now, and
// which thread sent it, so a delegate's work stands under the task that the operator knows. Only read, from the base T3
// keeps on this machine; where there is none, or another version keeps it otherwise, nothing is known and the page names
// a thread as its agent does.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'

const BASE = path.join(os.homedir(), '.t3', 'userdata', 'statev2.sqlite')
// A look takes a tenth of a second
const LOOK_MS = 60000
const SOONER_MS = 10000

const none = { sessions: new Map(), folders: new Map(), parents: new Map(), titles: new Set(), created: new Map(), chats: new Map() }
let known = { at: 0, ...none }
let Base = null
try {
  // Says on every start that it is an experiment
  const told = process.emitWarning
  process.emitWarning = () => {}
  ;({ DatabaseSync: Base } = await import('node:sqlite'))
  process.emitWarning = told
} catch { /* an older Node: no thread is known */ }

const flat = folder => folder.replaceAll('\\', '/').toLowerCase()
function read (root) {
  const base = new Base(BASE, { readOnly: true })
  try {
    const project = base.prepare('select project_id, workspace_root from projection_projects').all().find(one => flat(one.workspace_root) === flat(root))
    if (!project) return none
    const threads = base.prepare(`select thread_id as id, title, json_extract(payload_json, '$.lineage.parentThreadId') as parent, created_at as created, json_extract(payload_json, '$.worktreePath') as folder,
      (select group_concat(json_extract(p.payload_json, '$.nativeThreadRef.nativeId')) from orchestration_v2_projection_provider_threads p where p.thread_id = t.thread_id) as sessions
      from orchestration_v2_projection_threads t where project_id = ? order by created_at desc`).all(project.project_id)
    const titles = new Map(threads.map(one => [one.id, one.title]))
    const found = { sessions: new Map(), folders: new Map(), parents: new Map(), titles: new Set(titles.values()), created: new Map(), chats: new Map() }
    const here = fs.readFileSync(path.join(path.dirname(BASE), 'environment-id'), 'utf8').trim()
    for (const { id, title, parent, folder, sessions, created } of threads) {
      found.created.set(title, Date.parse(created))
      // The newest of a title comes first
      if (!found.chats.has(title)) found.chats.set(title, `t3code://threads/${encodeURIComponent(here)}/${encodeURIComponent(id)}`)
      for (const session of sessions?.split(',') ?? []) found.sessions.set(session, title)
      // The first thread of a worktree is the one it was made for, and comes last here
      if (folder) found.folders.set(flat(folder), title)
      if (titles.has(parent) && titles.get(parent) !== title) found.parents.set(title, titles.get(parent))
    }
    return found
  } finally { base.close() }
}

// `sessions` and `folders` name a thread, `titles` are all there are, `created` when each began, `parents` the one that sent it,
// `chats` the address T3 opens it by. Read again after a minute, sooner where a session just met is not among them (`missing`)
export function threadsNow (root, missing = false) {
  if (Base && Date.now() - known.at > (missing ? SOONER_MS : LOOK_MS)) {
    try { known = { at: Date.now(), ...read(root) } } catch { known.at = Date.now() }
  }
  return known
}
