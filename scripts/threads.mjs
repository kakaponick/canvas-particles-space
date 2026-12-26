// The processors a run may share out among: the machine's threads, or the quota of the pod it runs on, which Node reads as
// its host's on a pod whose cgroups are of the first version (TOLD_ROOM in pod_queue.mjs tells it).
import os from 'node:os'
import process from 'node:process'

export const threads = () => Math.min(os.availableParallelism(), Number(process.env.SPACE_CPUS) || Infinity)
