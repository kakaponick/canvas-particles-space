# The near table's run (v5_attach.py --near: q 30 to 1100, finer in ln q and the heavier's spin), by pod_job.mjs
# as v5_job.sh, which it sources from /w beside it:
#
#   withsecret RUN_POD -- node <runpod-rent>/pod_job.mjs scripts/ringdown/v5_near_job.sh <out dir> \
#     --files scripts/ringdown/v5_attach.py,scripts/ringdown/v5_job.sh --budget <left> --rate-cap 0.20 --prefix e12-near
#   node scripts/ringdown/v5_table.mjs <main run>/v5hm_attach.json <out dir>/v5hm_near.json
OUT=pub/v5hm_near.json
ARGS=--near
. ./v5_job.sh
