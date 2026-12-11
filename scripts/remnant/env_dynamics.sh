#!/bin/bash
# The Python that follows a pair's last 100 M by NRSur7dq4's own dynamics (scripts/remnant/last_stretch.py): an
# environment of conda-forge's gwsurrogate in ~/e15/gws (36 MB of packages beside those E19's environment
# left in micromamba's cache), surfinBH beside it, and the surrogate's data, NRSur7dq4.h5 of
# zenodo.org/records/3455886 (17 479 528 bytes, md5 8e033ba4e4da1534b3738ae51549fb98), in ~/e15/nrsur.
#   bash scripts/remnant/env_dynamics.sh
set -eu
mamba="${E15_MAMBA:-$HOME/e19/bin/micromamba}"
env="$HOME/e15/gws"
[ -x "$env/bin/python" ] || "$mamba" create -y -q -p "$env" -c conda-forge python=3.11 gwsurrogate
"$env/bin/python" -m pip install --quiet --disable-pip-version-check --no-deps surfinBH
mkdir -p "$HOME/e15/nrsur"
file="$HOME/e15/nrsur/NRSur7dq4.h5"
for try in 1 2 3 4; do
  curl -L --fail --silent --show-error --retry 3 --max-time 1200 -C - -o "$file" "https://zenodo.org/api/records/3455886/files/NRSur7dq4.h5/content" && break
  sleep 5
done
sum=$(md5sum "$file" | cut -d' ' -f1)
echo "size $(stat -c %s "$file") md5 $sum"
[ "$sum" = 8e033ba4e4da1534b3738ae51549fb98 ] || { echo FAILED; exit 1; }
"$env/bin/python" -c "import gwsurrogate, surfinBH, sklearn; print('gwsurrogate', gwsurrogate.__version__ if hasattr(gwsurrogate, '__version__') else '?', 'surfinBH', surfinBH.__version__)"
echo "DONE $env"
