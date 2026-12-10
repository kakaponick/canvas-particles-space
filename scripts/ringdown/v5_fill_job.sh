# The fill run (v5_attach.py --fill: no grid, the check points the main table's steps below the near one lack),
# by pod_job.mjs as v5_job.sh, which it sources from /w beside it:
#
#   withsecret RUN_POD -- node <runpod-rent>/pod_job.mjs scripts/ringdown/v5_fill_job.sh <out dir> \
#     --files scripts/ringdown/v5_attach.py,scripts/ringdown/v5_job.sh --budget <left> --rate-cap 0.20 --prefix e12-fill
#   node scripts/ringdown/v5_table.mjs <main run>/v5hm_attach.json <near run>/v5hm_near.json <out dir>/v5hm_fill.json
OUT=pub/v5hm_fill.json
ARGS=--fill
. ./v5_job.sh
