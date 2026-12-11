#!/bin/bash
# The data a kick is read from past NRSur7dq4Remnant's reach, for a pair with its spins along the orbit to the
# heavier at 8 times the lighter (scripts/remnant/kick_way.py), each into a folder of its own under ~/e15:
#   fit3/fit_3dq8.h5      NRSur3dq8Remnant (Varma et al. 2019, arXiv:1809.09125), the kick numerical relativity
#                         found, 453 688 bytes, zenodo.org/records/1435751
#   hyb/NRHybSur3dq8.h5   NRHybSur3dq8 (Varma et al. 2019, arXiv:1812.07865), the pair's wave, which says how far
#                         the line turns over the last 100 M, 212 935 992 bytes, zenodo.org/records/3348115
# The Python is scripts/remnant/env_dynamics.sh's. A file already whole is left alone, a broken fetch carried on
# from where it stopped.
#   bash scripts/remnant/env_wave.sh
set -u
failed=0
fetch () {
  mkdir -p "$HOME/e15/$1"
  file="$HOME/e15/$1/$2"
  for try in 1 2 3 4 5 6; do
    [ -f "$file" ] && [ "$(md5sum "$file" | cut -d' ' -f1)" = "$4" ] && break
    curl -L --fail --silent --show-error --retry 3 --max-time 3600 -C - -o "$file" "$3" || sleep 5
  done
  sum=$(md5sum "$file" | cut -d' ' -f1)
  echo "$2: size $(stat -c %s "$file") md5 $sum"
  [ "$sum" = "$4" ] || { echo "$2: FAILED"; failed=1; }
}
fetch fit3 fit_3dq8.h5 "https://zenodo.org/api/records/1435751/files/remnant_fits/fit_3dq8.h5/content" 929a3604167482394252f04f1a95c509
fetch hyb NRHybSur3dq8.h5 "https://zenodo.org/api/records/3348115/files/NRHybSur3dq8.h5/content" b42cd577f497b1db3da14f1e4ee0ccd1
exit $failed
