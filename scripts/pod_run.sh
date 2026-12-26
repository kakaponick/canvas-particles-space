#!/bin/bash
# One command of a checkout, on the pod (scripts/pod.mjs, `run`):
#   run.sh <folder> <commit> <page | packages | bare> <command...>
# The folder is laid out at the commit just pushed; its packages are installed where the lock file moved and its page is
# built where the page's sources did, as the third word asks; the command runs in it. Commands of one folder follow one
# another; those of several run side by side, and what draws takes the pod's own turn at the card (turn.mjs). What the
# command wrote in scratch/ or a folder of POD_BACK, or its line names, is copied into the job's own new/ beside its output,
# for the client to fetch: the next command of the folder may lay it out anew before that. A folder made for one job alone
# (named by it) is taken away after it.
W=${POD_ROOT:-/w}
NAME=$1 COMMIT=$2 NEEDS=$3
shift 3
JOB=$PWD
AT=$W/at/$NAME
# What comes back is asked for however the command ends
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
flock -n 9 || { echo "pod: another command of $NAME is running, waiting for it"; flock 9; }

[ -d "$AT" ] || git -C "$W/repo.git" worktree add -q --detach "$AT" "$COMMIT" || exit 90
cd "$AT" || exit 90
git checkout -qf --detach "$COMMIT" && git clean -fdq || exit 90

if [ "$NEEDS" != bare ]; then
  LOCK=$(git rev-parse "$COMMIT:pnpm-lock.yaml")
  if [ "$(cat node_modules/.pod-lock 2> /dev/null)" != "$LOCK" ]; then
    echo "pod: installing the packages"
    pnpm install --frozen-lockfile > "$AT.log" 2>&1 || { tail -20 "$AT.log"; exit 91; }
    echo "$LOCK" > node_modules/.pod-lock
  fi
fi

# A page is built once for each state of what it is built from, and shared by the folders that hold that state
if [ "$NEEDS" = page ]; then
  KEY=$(git ls-tree "$COMMIT" src public index.html vite.config.ts tsconfig.json package.json pnpm-lock.yaml films/opening scripts/film_lengths.mjs | sha1sum | cut -c1-16)
  exec 8> "$W/dist/$KEY.lock"
  flock 8
  if [ ! -f "$W/dist/$KEY/index.html" ]; then
    echo "pod: building the page"
    # A build that was cut short left its half in a folder of its own, which this one empties
    pnpm exec vite build --outDir "$W/dist/$KEY.new" --emptyOutDir > "$AT.log" 2>&1 || { tail -30 "$AT.log"; exit 92; }
    mv "$W/dist/$KEY.new" "$W/dist/$KEY"
  fi
  exec 8>&-
  export SPACE_DIST=$W/dist/$KEY
fi

# The folders git ignores and a command writes into (scratch/, a film's out/) come with no push
mkdir -p scratch
for WORD in "$@"; do [[ $WORD =~ ^[A-Za-z0-9_][A-Za-z0-9._/-]*/[A-Za-z0-9._-]+$ ]] && mkdir -p "$(dirname "$WORD")"; done
export CHROME_PATH=/usr/local/bin/chrome-card
touch "$AT.start"
"$@" 9>&-
CODE=$?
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
