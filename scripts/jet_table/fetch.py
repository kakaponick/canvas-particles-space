"""Download snapshots of the GRMHD library (thz.astro.illinois.edu/v3_grmhd.html, CC BY 4.0) and keep each one's
phi-averages (kharma.py) in a cache folder, deleting the snapshot once it is read: 151 MB a snapshot in, 2.2 MB
out. A snapshot already in the cache is not fetched again, so a run that stopped goes on where it was.

  python -I scripts/jet_table/fetch.py --cache <folder> [--models MAD+0.94,SANE0] [--first 5000] [--count 200]
      [--every 5] [--workers 4]

The models are the library's: MAD and SANE at spins -0.94, -0.5, 0, +0.5, +0.94, SANE -0.94 from its rerun
("-0.94 (new)", footnote 23 of the paper). Snapshot n stands at t = 5 n r_g / c: 5000 to 6000 are t = 25 000 to
30 000. It needs Python with numpy and h5py, and curl. On this machine they stand in a venv: run this script,
build.py and check_energy.py with C:/Users/kakaponick/grmhd_venv/Scripts/python.exe -I (the machine's python
has no numpy); the averages of 1 456 snapshots stand in C:/Users/kakaponick/grmhd_cache.

The link gives some 14 MB/s whatever the workers, and a background shell stops at two hours: start it in the
background with `--workers 8`, start it again each time the cap stops it, and build a model's table
(build.py --models) as soon as its snapshots are in. A snapshot a stopped fetch left cut short in the cache's
tmp/ opens once a copy is padded to its stored length (`truncate -s 151038200`): its primitives lie whole from
offset 43 256, so the rows in r before the cut read true.
"""
import argparse
import os
import subprocess
import sys
import time
from multiprocessing import Pool

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kharma  # noqa: E402

BASE = "https://thz.astro.illinois.edu/v3_grmhd"
MODELS = {
    "MAD-0.94": "MAD/a-0.94", "MAD-0.5": "MAD/a-0.5", "MAD0": "MAD/a0", "MAD+0.5": "MAD/a+0.5", "MAD+0.94": "MAD/a+0.94",
    "SANE-0.94": "SANE/a-0.94_new", "SANE-0.5": "SANE/a-0.5", "SANE0": "SANE/a0", "SANE+0.5": "SANE/a+0.5", "SANE+0.94": "SANE/a+0.94",
}
GRID = "288x128x128"


def read(h5):
    """A snapshot's averages, or None and why it could not be read."""
    try:
        return kharma.average(h5), ""
    except Exception as error:
        return None, str(error)


def one(task):
    cache, model, n = task
    out = os.path.join(cache, model, "%05d.npz" % n)
    if os.path.exists(out):
        return model, n, "kept"
    os.makedirs(os.path.join(cache, model), exist_ok=True)
    tmp = os.path.join(cache, "tmp")
    os.makedirs(tmp, exist_ok=True)
    h5 = os.path.join(tmp, "%s_%05d.h5" % (model, n))
    url = "%s/%s/%s/torus.out0.%05d.h5" % (BASE, MODELS[model], GRID, n)
    # A snapshot a stopped run left whole is read as it is: asked for again from its end, the server answers
    # that nothing is left to send, which curl takes for a failure
    sums, error = read(h5) if os.path.exists(h5) else (None, "")
    if sums is None:
        for attempt in range(6):
            done = subprocess.run(["curl", "-sfL", "-C", "-", "--retry", "3", "-m", "1800", "-o", h5, url])
            if done.returncode == 0:
                break
            time.sleep(5 + 10 * attempt)
        else:
            if os.path.exists(h5):  # the next run starts it afresh
                os.remove(h5)
            return model, n, "failed to download"
        sums, error = read(h5)
    if sums is None:  # a truncated file: fetched again next run
        os.remove(h5)
        return model, n, "unreadable: %s" % error
    np.savez(out + ".part.npz", **{k: np.asarray(v, dtype=np.float32 if np.ndim(v) else np.float64) for k, v in sums.items()})
    os.replace(out + ".part.npz", out)
    os.remove(h5)
    return model, n, "t=%.1f" % sums["t"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", required=True)
    parser.add_argument("--models", default=",".join(MODELS))
    parser.add_argument("--first", type=int, default=5000)
    parser.add_argument("--count", type=int, default=200)
    parser.add_argument("--every", type=int, default=5)
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    models = args.models.split(",")
    tasks = [(args.cache, m, args.first + i * args.every) for m in models for i in range(args.count)]
    started = time.time()
    with Pool(args.workers) as pool:
        for i, (model, n, what) in enumerate(pool.imap(one, tasks)):
            print("%5d/%d %6.0fs %s %05d %s" % (i + 1, len(tasks), time.time() - started, model, n, what), flush=True)


if __name__ == "__main__":
    main()
