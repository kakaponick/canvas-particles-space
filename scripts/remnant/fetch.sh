#!/bin/bash
# Fetches NRSur7dq4Remnant's fit data (Varma et al. 2019), 131 603 608 bytes, into a folder of its own in the
# Linux home, and checks it against Zenodo's md5. A broken fetch is carried on from where it stopped.
#   bash scripts/remnant/fetch.sh [folder, ~/e15/fit by default]
# The scripts of this folder run under WSL, started from PowerShell (wsl.exe -d Ubuntu -- bash
# /mnt/c/<checkout>/scripts/remnant/fetch.sh): Git Bash turns an argument that starts with a slash into a path
# under its own folder before wsl.exe receives it. A run of minutes is started as scripts/ringdown/v5_attach.py's
# header says, and what it prints goes to a file under /mnt/c, beside the checkout: the distro stops when its last
# session ends and starts again with /tmp empty.
set -u
folder="${1:-$HOME/e15/fit}"
mkdir -p "$folder"
file="$folder/fit_7dq4.h5"
url="https://zenodo.org/api/records/3455886/files/remnant_fits/fit_7dq4.h5/content"
for try in 1 2 3 4 5 6; do
  curl -L --fail --silent --show-error --retry 3 --max-time 3000 -C - -o "$file" "$url" && break
  echo "try $try stopped at $(stat -c %s "$file" 2>/dev/null || echo 0) bytes"
  sleep 5
done
size=$(stat -c %s "$file" 2>/dev/null || echo 0)
sum=$(md5sum "$file" | cut -d' ' -f1)
echo "size $size md5 $sum"
if [ "$size" = 131603608 ] && [ "$sum" = a54e41ecff465a427b32674c0a40a05e ]; then echo "DONE $file"; else echo "FAILED"; exit 1; fi
