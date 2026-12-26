// Rented machines with a card each: the agents write here, and the pods count, compile and draw. The `pod-swarm` skill
// says how a task is cut among them.
//
//   withsecret RUN_POD -- node scripts/pod.mjs up [<pod>...] [--hours 3] [--rate 1] [--budget 2] [--wait 15] [--idle 5] [--card <name>,...] [--cpus 4] [--encoder] [--dry]
//   withsecret RUN_POD -- node scripts/pod.mjs up <pod>... --again        a pod that ended, in what is left of its yes
//   node scripts/pod.mjs run [--pod <pod>] [--detach] [--bare | --no-page] [--with <path>]... [--back <folder>]... -- <command...>
//   node scripts/pod.mjs wait [--any] [--most 9] [<job>...]     to the end of what this checkout sent: no polling
//   node scripts/pod.mjs follow <job>        its output from the start, and what it wrote brought back
//   node scripts/pod.mjs stop <job>...       ends them; nothing they wrote comes back
//   node scripts/pod.mjs status              every pod that is up, its load, its jobs, its dollars, and who waits for a place
//   node scripts/pod.mjs waits [--hours 24]  how long the commands waited for a place, and how long they ran
//   withsecret RUN_POD -- node scripts/pod.mjs down <pod>... | --all    those pods, or every agent's
//   node scripts/pod.mjs --help              this text
//
// up rents the pods named (`main` by default) side by side and exits 3 when one of them got no card. It waits for the
// operator's yes to their number, the hours, the dearest $/h (--rate) and the dollars of all of them together
// (--budget, shared evenly). The first card free is taken, the cheapest first, Secure and Community alike, looked for
// once a minute for --wait minutes; a pod whose Chrome does not see its card is deleted and the next card tried. A pod
// ends by itself: at its last moment (--hours, or sooner where its dollars at its card's price run out), or after
// --idle minutes without a command, twice that before its first one and while a result stands that nobody fetched. The
// next pod is ready in a minute or two, so an idle one is ended rather than kept: --again orders one more by the same
// yes (pod_yes.mjs), to the same last moment and for the dollars left. Runpod deletes a pod as its main process ends,
// and stops it a few minutes past its last moment should that process hang. --dry shows the cards, the limits and the
// request, and rents nothing. --card takes only cards whose names hold one of the words given ("RTX 5090,RTX PRO 6000
// Blackwell"); --cpus takes only machines with so many processors for it; --encoder waits for the card's own encoder
// too, two minutes at most past ready, and drops a pod whose host gives none. Whether a card in stock stands in a
// machine that --cpus or --encoder takes shows only as it is ordered.
//
// `--pod shared`, or no --pod while a shared pod is up, gives the command to the queue for all of them (pod_queue.mjs),
// `--pod shared-2` too; `waiting for a place` says it stands there, and the tree is sent as the place comes. A pod of
// another name is its task's own and takes whatever it is given at once. SPACE_POD=<pod> stands for --pod, and sends there
// the scripts that send themselves (pod_first.mjs) too.
//
// run needs no key. It sends the working tree as it stands, uncommitted edits too, runs the command in it, and brings
// back what the command wrote and either its line names or lies in scratch/:
//   node scripts/pod.mjs run -- node scripts/lab.mjs shaders
//   node scripts/pod.mjs run --detach --bare -- python3 scratch/reference.py scratch/reference.json
// A file the line names goes along though git ignores it; another one (a script's own reading) is named by --with, and a
// folder whose new files are to come back though the line names none of them by --back.
// run ends when the command does, and its last line tells how: `ended with <code>`, or `was killed`, of which nothing comes
// back. It is run in the foreground, several side by side in one Bash call (`a & b & wait`), which itself ends with 0
// whatever they did: each one's last line names its command. Its code is the command's own, but for two: 3 when nothing came
// of it on a pod (none is up or answers, the tree did not go over, the pod ended in the middle), so what its last line names
// is mended and it is sent again, and 75 when the connection was lost and the job may still run there: `pod.mjs wait` takes
// it up. A call cut before the end leaves its job at work too: `pod.mjs wait`, or the same command sent again, which takes
// the job up where the tree is the same and ends it where the tree has moved on. While a pod is being raised, a command for
// it waits. --detach is for a job longer than its caller may run: it prints the job and returns, the job runs in a folder
// of its own, beside the checkout's other commands, and `pod.mjs wait` or `follow` alone brings its files back, once, while
// the pod stands, ten minutes after its end where nobody uses the pod.
//
// wait stands until all that this checkout has in the queue or at work has ended, or the jobs named, or with --any the
// first of them. It tells each one's end with the last lines of its output, whose whole lies in the file it names, and names
// what failed in the ten minutes before it was asked. It ends with 0, with 1 where one of them did not end with 0, or after
// --most minutes with 75, the rest still at work: call it again. A command killed while it stood in the queue left nothing
// to wait for: it is sent again.
//
// The page is built on the pod, once for each state of its sources; --no-page for a command that draws no page (a law, the
// lab), --bare for one that needs no packages of the repository either (Python, with numpy, scipy, numba, sympy and
// mpmath). Chrome draws there by Vulkan, which builds every program of the scene in seconds and draws a full field as fast
// as OpenGL, whose builds take a minute. A film that `space.mjs render` makes comes here while it is encoded, is whole here
// as its render ends, and is laid out with its index at the start; pod_film.mjs renders a reel's parts side by side, on one
// pod or several. The host is another's machine: a secret never goes there.
//
// The queue is one for every checkout, so its rules are one: a checkout whose branch changed none of pod.mjs, pod_client.mjs,
// pod_queue.mjs, pod_yes.mjs, pod_run.sh, pod_start.sh and turn.mjs runs them as the main checkout holds them, however old it
// is itself (SPACE_POD_OWN=1: its own).
//
// lab.mjs mirrors judges every row there but the ones the Linux driver cannot hold (scripts/mirrors/on_linux.mjs).
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const TOOL = ['pod.mjs', 'pod_client.mjs', 'pod_queue.mjs', 'pod_yes.mjs', 'pod_run.sh', 'pod_start.sh', 'turn.mjs']
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

// The folder the tool is run from
function rules () {
  if (process.env.SPACE_POD_OWN) return HERE
  try {
    const main = path.join(path.dirname(git(HERE, 'rev-parse', '--path-format=absolute', '--git-common-dir')), 'scripts')
    const text = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8').replaceAll('\r\n', '\n')
    if (path.relative(main, HERE) === '' || TOOL.every(name => text(main, name) === text(HERE, name))) return HERE
    // Whose words differ: a branch at work on the tool runs its own, and nobody runs what lies uncommitted in the main one
    if (git(HERE, 'diff', '--name-only', git(HERE, 'merge-base', 'HEAD', 'master'), '--', ...TOOL) !== '') return HERE
    return git(main, 'diff', '--name-only', 'HEAD', '--', ...TOOL) === '' && git(main, 'branch', '--show-current') === 'master' ? main : HERE
  } catch {
    return HERE
  }
}

await import(pathToFileURL(path.join(rules(), 'pod_client.mjs')).href)
