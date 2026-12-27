#!/bin/bash
# One command of a checkout, on the pod (scripts/pod.mjs, `run`):
#   run.sh <folder> <commit> <page | packages | bare> <command...>
# The folder is laid out at the commit just pushed; as the third word asks, its packages are installed where the lock
# file moved and its page is built where the page's sources did; the command runs in it.
# - Commands run side by side: one whose folder is taken makes its own, named by the job and taken away after it. What
#   draws takes the pod's own turn at the card (turn.mjs).
# - What the command wrote in scratch/ or a folder of POD_BACK, or its line names, is copied into the job's own new/
#   beside its output, for the client to fetch: the folder's next command may lay it out anew before that.
W=${POD_ROOT:-/w}
NAME=$1 COMMIT=$2 NEEDS=$3
shift 3
JOB=$PWD
AT=$W/at/$NAME
# The client asks for it however the command ends
: > "$JOB/new.txt"
finish () {
  if [[ $NAME == *".$(basename "$JOB")" ]]; then
    cd "$JOB" && git -C "$W/repo.git" worktree remove --force "$AT" 2> /dev/null
    rm -f "$AT.start" "$AT.log" "$AT.lock"
  fi
}
trap finish EXIT
export PATH=$PATH:/usr/local/bin
# The pod's clock of idle time stands while a command runs
(while kill -0 $$ 2> /dev/null; do touch "$W/used"; sleep 20; done) > /dev/null 2>&1 &
exec 9> "$AT.lock"
flock -n 9 || { NAME=$NAME.$(basename "$JOB"); AT=$W/at/$NAME; exec 9> "$AT.lock"; flock 9; }

[ -d "$AT" ] || git -C "$W/repo.git" worktree add -q --detach "$AT" "$COMMIT" || exit 90
cd "$AT" || exit 90
git checkout -qf --detach "$COMMIT" && git clean -fdq || exit 90

wait_for_python_libraries () {
  local STAGES=$W/pub/stages.txt
  [ -f "$STAGES" ] || return
  for _ in {1..180}; do grep -q "Python's libraries" "$STAGES" && return; sleep 1; done
}
[ "$NEEDS" = bare ] && wait_for_python_libraries

# One lock file's packages are installed once a pod, each folder's node_modules a link to them: a copy in each (330 MB)
# fills the pod's disk
if [ "$NEEDS" != bare ]; then
  M=$W/modules/$(git rev-parse "$COMMIT:pnpm-lock.yaml")
  mkdir -p "$W/modules"
  exec 7> "$M.lock"
  flock 7
  if [ ! -f "$M/ready" ]; then
    echo "pod: installing the packages"
    mkdir -p "$M"
    for FILE in package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc patches; do [ -e "$FILE" ] && cp -r "$FILE" "$M/"; done
    (cd "$M" && pnpm install --frozen-lockfile) > "$AT.log" 2>&1 || { tail -20 "$AT.log"; exit 91; }
    touch "$M/ready"
  fi
  exec 7>&-
  if [ ! -L node_modules ]; then rm -rf node_modules && ln -s "$M/node_modules" node_modules; fi
fi

# A page is built once per state of its sources, shared by the folders that hold that state and by the standing pods
# (POD_KIN, their ids): each serves what it built on its port 8080, without public/, which every checkout holds
if [ "$NEEDS" = page ]; then
  KEY=$(git ls-tree "$COMMIT" src public index.html vite.config.ts tailwind.config.js postcss.config.js tsconfig.json package.json pnpm-lock.yaml films/opening scripts/film_lengths.mjs | sha1sum | cut -c1-16)
  exec 8> "$W/dist/$KEY.lock"
  flock 8
  if [ ! -f "$W/dist/$KEY/index.html" ]; then
    # Leftovers of a build cut short
    NEW=$W/dist/$KEY.new
    rm -rf "$NEW" "$NEW".*
    ASKED=
    for KIN in $POD_KIN; do
      curl -sfm 20 --connect-timeout 3 -o "$NEW.$KIN" "https://$KIN-8080.proxy.runpod.net/page-$KEY.tgz" &
      ASKED="$ASKED $KIN:$!"
    done
    for ONE in $ASKED; do
      # Only an archive that came whole
      if wait "${ONE#*:}" && [ ! -d "$NEW" ]; then
        mkdir "$NEW" && cp -r public/. "$NEW/" && tar xzf "$NEW.${ONE%:*}" -C "$NEW" && echo "pod: the page was built on another pod" || rm -rf "$NEW"
      fi
      rm -f "$NEW.${ONE%:*}"
    done
    if [ ! -d "$NEW" ]; then
      echo "pod: building the page"
      pnpm exec vite build --outDir "$NEW" --emptyOutDir > "$AT.log" 2>&1 || { tail -30 "$AT.log"; exit 92; }
      (cd "$NEW" && tar cz --exclude-from=<(cd "$AT/public" && find . -type f) -f "$W/pub/$KEY.part" . && mv "$W/pub/$KEY.part" "$W/pub/page-$KEY.tgz")
    fi
    mv "$NEW" "$W/dist/$KEY"
  fi
  exec 8>&-
  touch "$W/dist/$KEY"
  find "$W/dist" "$W/pub" -mindepth 1 -maxdepth 1 \( -type d -o -name 'page-*' \) -mmin +120 -exec rm -rf {} +
  export SPACE_DIST=$W/dist/$KEY
fi

# The folders git ignores and a command writes into (scratch/, a film's out/) come with no push
mkdir -p scratch
for WORD in "$@"; do [[ $WORD =~ ^[A-Za-z0-9_][A-Za-z0-9._/-]*/[A-Za-z0-9._-]+$ ]] && mkdir -p "$(dirname "$WORD")"; done
export CHROME_PATH=/usr/local/bin/chrome-card
touch "$AT.start"
"$@" 9>&-
CODE=$?
# A browser keeps what it reads on the disk, and with none left says that a picture which is there cannot be read
DISK=$(df --output=avail -BG . | tail -1 | tr -dc 0-9)
if [ "${DISK:-99}" -lt 5 ]; then echo "pod: $DISK GB of its disk free, too little for a browser: remove what your jobs left there (du -sh /tmp/* $W/*)"; fi
mkdir -p "$JOB/new"
kept () {
  local ONE
  for ONE in scratch $POD_BACK; do [[ $1 == "$ONE"/* ]] && return; done
  [[ " $LINE " == *"$1"* ]]
}
LINE="$*"
find . \( -name node_modules -o -name .git \) -prune -o -type f -newer "$AT.start" -printf '%P\n' | while IFS= read -r FILE; do
  if kept "$FILE"; then cp --parents -t "$JOB/new" -- "$FILE" && stat -c "%s $FILE" -- "$FILE"; fi
done > "$JOB/new.txt"
exit $CODE
