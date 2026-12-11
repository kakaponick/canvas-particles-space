#!/bin/bash
# The Python that reads NRSur7dq4Remnant's fit (scripts/remnant/build.py): a venv in ~/e15/env over E19's
# environment of conda-forge's pyseobnr (~/e19/env: numpy, scipy, h5py, lal, pyseobnr), with surfinBH and the
# scikit-learn it evaluates its fits by added, some 15 MB of wheels. surfinBH is taken without what it names
# beside them (lalsuite and gwsurrogate, which it reads only to evolve spins from another epoch).
#   bash scripts/remnant/env.sh
set -eu
base="${E15_BASE:-$HOME/e19/env/bin/python}"
env="$HOME/e15/env"
[ -x "$env/bin/python" ] || "$base" -m venv --system-site-packages "$env"
"$env/bin/python" -m pip install --quiet --disable-pip-version-check scikit-learn
"$env/bin/python" -m pip install --quiet --disable-pip-version-check --no-deps surfinBH
"$env/bin/python" -m pip list 2>/dev/null | grep -i -E 'surfin|scikit|joblib|threadpool|numpy|scipy|h5py|pyseobnr'
"$env/bin/python" -c "import surfinBH, sklearn; print('surfinBH', surfinBH.__version__ if hasattr(surfinBH, '__version__') else '?', 'sklearn', sklearn.__version__); print(surfinBH.__file__)"
echo "DONE $env"
