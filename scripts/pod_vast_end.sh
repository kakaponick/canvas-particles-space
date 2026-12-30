# What a machine of Vast.ai does for itself, read by pod_start.sh there (END_B64): it tells the queue its room, counts its
# dollars, and destroys itself, since nothing of Vast's does at an hour of ours.
# Vast lays a key of the machine's own in it (CONTAINER_API_KEY), by which its docs say it may be stopped or destroyed.
VAST=https://console.vast.ai/api/v0/instances
ME=${CONTAINER_ID:-${VAST_CONTAINERLABEL#C.}}
# Its share of the host: Vast lets a container burst over it, so nproc and a quota may tell the whole host
echo "$POD_CPUS $POD_GB" > room
echo "$POD_TOKEN" > pub/token.txt

ask_vast () { # <method> <body>: the answer's code, 000 where none came
  curl -sS -m 30 -o /tmp/vast-said -w '%{http_code}' -X "$1" -H "Authorization: Bearer $CONTAINER_API_KEY" -H 'Content-Type: application/json' -d "$2" "$VAST/$ME/" 2> /dev/null
}

# Before anything is laid in: a key that may not write the label the machine has already, which changes nothing, may not
# destroy it either. A start of what runs, the proof Vast's docs name, is no empty act: some hosts start the container again
prove_end () {
  local CODE TRY
  [ -n "$ME" ] && [ -n "$CONTAINER_API_KEY" ] || { echo 'it cannot end itself: Vast laid no key in it'; return 1; }
  for TRY in 1 2 3; do
    CODE=$(ask_vast PUT "{\"label\": \"$POD_LABEL\"}")
    case "$CODE" in
      200) return 0 ;;
      401 | 403) echo "it cannot end itself: its key is refused ($CODE)"; return 1 ;;
    esac
    sleep 3
  done
  echo "it cannot end itself: Vast does not answer it ($CODE)"
  return 1
}

# The dollars of the bytes it took and sent, and whether they and its hours have come to its share of the yes
over_budget () {
  local SENT
  SENT=$(awk -v down="$POD_DOWN" -v up="$POD_UP" 'NR > 2 && !/^ *lo:/ { sub(/^[^:]*:/, ""); $0 = $0; d += $1 * down; u += $9 * up } END { printf "%.4f", (d + u) / 1e9 }' "${NET:-/proc/net/dev}")
  echo "$SENT" > pub/traffic.new && mv pub/traffic.new pub/traffic.txt
  awk -v sent="$SENT" -v hours="$(($(date +%s) - POD_FROM))" -v hourly="$POD_HOURLY" -v most="$POD_DOLLARS" 'BEGIN { exit !(sent + hours / 3600 * hourly >= most) }'
}

# Never returns: a process that ends may be started again by its host, or leave the machine stopped with its disk billed.
# Where the destruction is refused the machine is stopped, which takes the card off the bill
end_machine () {
  local CODE PAUSE=5
  while :; do
    CODE=$(ask_vast DELETE '{}')
    stage "destroying itself: $CODE"
    case "$CODE" in 401 | 403) stage "stopping itself: $(ask_vast PUT '{"state": "stopped"}')" ;; esac
    sleep $PAUSE
    [ $PAUSE -lt 60 ] && PAUSE=$((PAUSE * 2))
  done
}
