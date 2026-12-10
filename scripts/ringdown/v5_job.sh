# The run of v5_attach.py on a rented pod, by pod_job.mjs of the runpod-rent skill, in /w beside the script:
#
#   withsecret RUN_POD -- node <runpod-rent>/pod_job.mjs scripts/ringdown/v5_job.sh <out dir> \
#     --files scripts/ringdown/v5_attach.py --budget 0.20 --rate-cap 0.30 --prefix e12-phases
#   node scripts/ringdown/v5_table.mjs <out dir>/v5hm_attach.json
#
# A rented machine waits for the operator's yes (CLAUDE.md, "Working here"); --dry, then --rehearse, before it.
# Workers: the container's CPU quota (cgroup v2, else v1), not the host's cores nproc reports, 16 at most, and
# no more than its memory holds at 1.5 GiB a worker: a run at q 1100 starts 10.5 M out and follows some 260 000
# M of inspiral, whose modes alone are a few hundred MB
W=0
[ -r /sys/fs/cgroup/cpu.max ] && W=$(awk '{ if ($1 == "max") print 0; else print int($1 / $2) }' /sys/fs/cgroup/cpu.max)
if [ "$W" -le 0 ] && [ -r /sys/fs/cgroup/cpu/cpu.cfs_quota_us ]; then Q=$(cat /sys/fs/cgroup/cpu/cpu.cfs_quota_us); P=$(cat /sys/fs/cgroup/cpu/cpu.cfs_period_us); [ "$Q" -gt 0 ] && W=$((Q / P)); fi
[ "$W" -gt 0 ] || W=$(nproc)
[ "$W" -gt 16 ] && W=16
L=$(cat /sys/fs/cgroup/memory.max 2>/dev/null || cat /sys/fs/cgroup/memory/memory.limit_in_bytes 2>/dev/null || echo max)
if [ "$L" != "max" ] && [ "$L" -lt 1000000000000 ]; then M=$((L / 1610612736)); [ "$M" -lt 1 ] && M=1; [ "$M" -lt "$W" ] && W=$M; fi
stage "workers $W"
# The script makes its own environment of conda-forge's pyseobnr in ./env and runs again in it
# OUT and ARGS, where set before it, name the table and add options (a run in parts, as v5_attach.py says)
python3 v5_attach.py --workers "$W" --out "${OUT:-pub/v5hm_attach.json}" ${ARGS:-}
