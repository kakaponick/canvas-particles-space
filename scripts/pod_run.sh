#!/bin/bash
# One command of a checkout, on the pod (scripts/pod.mjs, `run`):
#   run.sh <folder> <commit> <page | packages | bare> <command...>
# The folder is laid out at the commit just pushed; as the third word asks, its packages are installed where the lock
# file moved and its page is built where the page's sources did; the command runs in it.
# - Commands run side by side: one whose folder is taken makes its own, named by the job and taken away after it. What
#   draws takes the pod's own turn at the card (turn.mjs).
# - What the command wrote in scratch/ or a folder of POD_BACK, or its line names, is copied into the job's own new/
#   beside its output, for the client to fetch: the folder's next command may lay it out anew before that.
# - Two words of a job go to the log beside its code: `ready`, the seconds it took to come to its command (the packages, the
#   page, a wait for its folder), and `browser`, cold or warm, which the film server (mcp/space_mcp.mjs) writes into POD_JOB.
# - A command at work for POD_LIMIT seconds is stopped, and ends with 124: a hung one holds the card, and all behind it
#   wait. What it wrote until then goes back like any other's.
# - POD_KEPT is the pod's folder for what outlives a job and its checkout: a cache, a browser that stays up. Each keeps to
#   a folder of its own there, and clears it itself.
BEGAN=$EPOCHREALTIME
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
# The pod's clock of idle time stands while a command runs, and the pages it draws by (`pages` of the job) stay fresh
(while kill -0 $$ 2> /dev/null; do touch "$W/used"; [ -f "$JOB/pages" ] && xargs touch -c < "$JOB/pages"; sleep 20; done) > /dev/null 2>&1 &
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
packages () { # of the folder it stands in, laid out at commit $1
  local M FILE
  M=$W/modules/$(git rev-parse "$1:pnpm-lock.yaml")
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
}
[ "$NEEDS" != bare ] && packages "$COMMIT"

# A page is built once per state of its sources, shared by the folders that hold that state and by the standing pods
# (POD_KIN, their addresses): each serves what it built on its port 8080, without public/, which every checkout holds. PAGE is
# where commit $1's stands; the folder is laid out at it.
# - The archive is not compressed: 155 of its 158 MB are pictures, which gzip leaves as they are after five seconds.
# - Vite names those by their bytes, the same in nearly every page, so a page holds links to the ones another has
share_pictures () { # of the page $1
  local FILE SAME
  find "$1/assets" -type f -size +100k | while IFS= read -r FILE; do
    for SAME in "$W"/dist/*/assets/"${FILE##*/}"; do
      if [ ! "$SAME" -ef "$FILE" ] && cmp -s "$SAME" "$FILE"; then ln -f "$SAME" "$FILE"; break; fi
    done
  done
}
page () {
  local KEY NEW ASKED KIN ONE AT_KIN=0 HERE=$PWD
  KEY=$(git ls-tree "$1" src public index.html vite.config.ts tailwind.config.js postcss.config.js tsconfig.json package.json pnpm-lock.yaml films/opening scripts/film_lengths.mjs | sha1sum | cut -c1-16)
  PAGE=$W/dist/$KEY
  exec 8> "$PAGE.lock"
  flock 8
  if [ ! -f "$PAGE/index.html" ]; then
    # Leftovers of a build cut short
    NEW=$PAGE.new
    rm -rf "$NEW" "$NEW".*
    ASKED=
    for KIN in $POD_KIN; do
      AT_KIN=$((AT_KIN + 1))
      curl -sfm 20 --connect-timeout 3 -o "$NEW.$AT_KIN" "$KIN/page-$KEY.tar" &
      ASKED="$ASKED $AT_KIN:$!"
    done
    for ONE in $ASKED; do
      # Only an archive that came whole
      if wait "${ONE#*:}" && [ ! -d "$NEW" ]; then
        mkdir "$NEW" && cp -r public/. "$NEW/" && tar xf "$NEW.${ONE%:*}" -C "$NEW" && echo "pod: the page was built on another pod" || rm -rf "$NEW"
      fi
      rm -f "$NEW.${ONE%:*}"
    done
    if [ ! -d "$NEW" ]; then
      echo "pod: building the page"
      pnpm exec vite build --outDir "$NEW" --emptyOutDir > "$AT.log" 2>&1 || { tail -30 "$AT.log"; exit 92; }
      (cd "$NEW" && tar c --exclude-from=<(cd "$HERE/public" && find . -type f) -f "$W/pub/$KEY.part" . && mv "$W/pub/$KEY.part" "$W/pub/page-$KEY.tar")
    fi
    share_pictures "$NEW"
    mv "$NEW" "$PAGE"
  fi
  exec 8>&-
  touch "$PAGE"
  echo "$PAGE" >> "$JOB/pages"
}
if [ "$NEEDS" = page ]; then
  page "$COMMIT"
  export SPACE_DIST=$PAGE
  # The page of the commit the branch left master at, for a command that holds the two side by side (run --base-page)
  if [ -n "$POD_BASE_PAGE" ]; then
    BASE_AT=$AT.base
    git -C "$W/repo.git" worktree remove --force "$BASE_AT" 2> /dev/null
    git -C "$W/repo.git" worktree add -q --detach "$BASE_AT" "$SPACE_BASE" && cd "$BASE_AT" || exit 90
    packages "$SPACE_BASE"
    page "$SPACE_BASE"
    export SPACE_DIST_BASE=$PAGE
    cd "$AT" && git -C "$W/repo.git" worktree remove --force "$BASE_AT"
  fi
fi
# A page goes two hours after its last command, its archive after twenty minutes: another pod asks for it while the
# checkouts that hold its state are at work
find "$W/dist" -mindepth 1 -maxdepth 1 -type d -mmin +120 -exec rm -rf {} + 2> /dev/null
find "$W/pub" -mindepth 1 -maxdepth 1 -name 'page-*' -mmin +20 -delete 2> /dev/null

# A browser keeps what it reads on the disk, and with none left says that a picture which is there cannot be read. Said
# before the command, whose failure it explains, and after one that filled the disk itself; the command runs all the same,
# since it may be the one that makes room
TOLD_FULL=
tell_full () {
  local DISK
  DISK=$(df --output=avail -BG . | tail -1 | tr -dc 0-9)
  if [ -z "$TOLD_FULL" ] && [ "${DISK:-99}" -lt 5 ]; then
    TOLD_FULL=1
    echo "pod: $DISK GB of its disk free$1, too little for a browser: remove what your jobs left there (du -sh /tmp/* $W/*), or have a new pod raised by up --disk 100 (--again brings this size back)"
  fi
}
tell_full

# The folders git ignores and a command writes into (scratch/, a film's out/) come with no push
mkdir -p scratch
for WORD in "$@"; do [[ $WORD =~ ^[A-Za-z0-9_][A-Za-z0-9._/-]*/[A-Za-z0-9._-]+$ ]] && mkdir -p "$(dirname "$WORD")"; done
# A rehearsal's pod names a browser of its own
export CHROME_PATH=${CHROME_PATH:-/usr/local/bin/chrome-card} POD_JOB=$JOB POD_KEPT=$W/kept
mkdir -p "$POD_KEPT"
# The processes of $1 and of all it started, itself first
tree () {
  ps -e -o pid=,ppid= | awk -v top="$1" '{ of[$2] = of[$2] " " $1 }
    END { n = split(top, all); for (i = 1; i <= n; i++) { print all[i]; m = split(of[all[i]], kids); for (j = 1; j <= m; j++) all[++n] = kids[j] } }'
}
# Whether those of $1 only wait for the card, which another job holds (turn.mjs): its time is not theirs
waits_for_card () {
  local HOLDS WAITER
  HOLDS=$(head -1 /tmp/space-chrome-turn 2> /dev/null | cut -d' ' -f1)
  [[ -z $HOLDS || " $1 " == *" $HOLDS "* ]] && return 1
  for WAITER in $(ls /tmp/space-chrome-queue 2> /dev/null | cut -d- -f2 | sed 's/^0*//'); do [[ " $1 " == *" $WAITER "* ]] && return; done
  return 1
}
watch_limit () { # of the process $1
  local ALL WORKED=0 SEEN=$SECONDS
  while sleep 5; do
    ALL=$(tree "$1" | tr '\n' ' ')
    waits_for_card "$ALL" || WORKED=$((WORKED + SECONDS - SEEN))
    SEEN=$SECONDS
    [ "$WORKED" -lt "$POD_LIMIT" ] && continue
    : > "$JOB/late"
    echo "pod: stopped at its limit, $((POD_LIMIT / 60)) min at work, its waits for the card left out. See why it hangs before you send it again. Meant to run longer: pod.mjs run --limit <minutes>, or SPACE_POD_LIMIT=<minutes> before a script that sends itself"
    kill -TERM $ALL 2> /dev/null
    sleep 5
    kill -KILL $ALL 2> /dev/null
    return
  done
}

touch "$AT.start"
awk "BEGIN { printf \"%.1f\", ${EPOCHREALTIME/,/.} - ${BEGAN/,/.} }" > "$JOB/ready"
"$@" 9>&- &
COMMAND=$!
watch_limit "$COMMAND" 9>&- &
WATCH=$!
wait "$COMMAND"
CODE=$?
if [ -f "$JOB/late" ]; then
  CODE=124
  wait "$WATCH"
else
  kill "$WATCH" 2> /dev/null
fi
tell_full ' after the command'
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
