#!/bin/bash
# The start of a rented pod that draws for this repository: scripts/pod.mjs rents it and hands it this file and
# pod_run.sh. This process is the pod: as it ends, Runpod deletes the pod (restarts.terminateOnExit), with no key and
# no network of the pod's own. It ends at POD_UNTIL (epoch seconds), after POD_IDLE seconds without a command (idle_limit),
# or a minute after its start failed. The stages and the start's log are served on port 8080.
W=/w
mkdir -p $W/pub $W/at $W/dist /root/.ssh /run/sshd
cd $W || exit 1
touch used
stage () { echo "$(date +%s) $*" >> $W/pub/stages.txt; }
fail () { stage "failed: $*"; touch $W/failed; exit 1; }
(cd pub && exec python3 -m http.server 8080) > /dev/null 2>&1 &

get_ready () {
  export DEBIAN_FRONTEND=noninteractive
  stage packages
  echo "$PUBLIC_KEY" > /root/.ssh/authorized_keys
  chmod 700 /root/.ssh && chmod 600 /root/.ssh/authorized_keys
  echo "$RUN_B64" | base64 -d > run.sh
  # Chrome, Node and Electron come while the system's own lists do: each is another server's
  curl -sSfLo chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb & CHROME=$!
  curl -sSfLo node.tar.xz "https://nodejs.org/dist/$NODE/node-$NODE-linux-x64.tar.xz" & NODE_COMES=$!
  curl -sSfLo electron.zip "https://github.com/electron/electron/releases/download/v$ELECTRON/electron-v$ELECTRON-linux-x64.zip" & ELECTRON_COMES=$!
  apt-get update -qq || fail "the system's lists"
  wait $CHROME || fail chrome
  apt-get install -y -qq ./chrome.deb openssh-server git xz-utils procps libvulkan1 vulkan-tools libegl1 libgl1 libglx0 libxext6 libx11-6 || fail packages
  /usr/sbin/sshd -o PasswordAuthentication=no -o PermitRootLogin=prohibit-password || fail sshd
  stage node
  wait $NODE_COMES && tar -xJf node.tar.xz -C /usr/local --strip-components=1 && rm node.tar.xz || fail node
  npm install -g --silent "pnpm@$PNPM" || fail pnpm

  # The driver's graphics half comes into the container by NVIDIA_DRIVER_CAPABILITIES=all; where a host leaves it
  # out, it is laid in from NVIDIA's own package of the same version
  stage card
  if ! ldconfig -p | grep -q libGLX_nvidia; then
    V=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1)
    for U in "https://us.download.nvidia.com/tesla/$V/NVIDIA-Linux-x86_64-$V.run" "https://us.download.nvidia.com/XFree86/Linux-x86_64/$V/NVIDIA-Linux-x86_64-$V.run"; do
      curl -sfL -m 240 -o nv.run "$U" && break
    done
    [ -s nv.run ] || fail "the driver's graphics libraries of $V"
    sh nv.run --extract-only --target nv > /dev/null
    L=/usr/lib/x86_64-linux-gnu
    cp -n nv/*.so."$V" $L/
    ln -sf "libGLX_nvidia.so.$V" $L/libGLX_nvidia.so.0
    ln -sf "libEGL_nvidia.so.$V" $L/libEGL_nvidia.so.0
    ldconfig
    mkdir -p /etc/vulkan/icd.d /usr/share/glvnd/egl_vendor.d
    cp nv/nvidia_icd.json /etc/vulkan/icd.d/
    cp nv/10_nvidia.json /usr/share/glvnd/egl_vendor.d/
  fi
  # Chrome as every script of the repository finds it (CHROME_PATH, pod_run.sh), by OpenGL (POD_GL=1) or by Vulkan:
  # pod.mjs says which when
  cat > /usr/local/bin/chrome-card <<'E'
#!/bin/bash
if [ "$POD_GL" = 1 ]; then WAY="--use-gl=angle --use-angle=gl-egl"; else WAY="--use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface"; fi
exec /usr/bin/google-chrome --no-sandbox $WAY "$@"
E
  chmod +x /usr/local/bin/chrome-card
  # A Chrome that does not reach the card draws on the processor and says nothing: it is asked what it draws with
  cat > card.html <<'E'
<script>
const gl = document.createElement('canvas').getContext('webgl2')
const info = gl && gl.getExtension('WEBGL_debug_renderer_info')
document.write('drawn by ' + (gl ? gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'nothing') + ' .')
</script>
E
  CARD=$(timeout 60 chrome-card --headless=new --ignore-gpu-blocklist --enable-gpu --dump-dom "file://$W/card.html" 2> /dev/null | grep -o 'drawn by [^<]*' | tail -1)
  case "$CARD" in *NVIDIA*) stage "$CARD" ;; *) fail "Chrome does not see the card: ${CARD:-no answer}" ;; esac

  stage repository
  # Whole, some seconds more than its last commit alone: a push to a clone cut short takes every older commit for one the
  # pod holds, sends nothing of it, and is refused ("unresolved deltas", "missing necessary objects")
  git clone -q --bare "$REPO" repo.git || fail repository
  # Its idle time is counted from here
  touch used
  stage ready
  # The pod already takes commands while these two come
  encoder
  # What a reference is counted with
  python3 -m pip install -q --root-user-action=ignore numpy scipy numba sympy mpmath && stage "Python's libraries"
}

encoder () {
  # The card's own H.264 encoder, by Electron and ffmpeg where the film server looks for them (findLocalEncoder in
  # mcp/space_mcp.mjs): Chrome on Linux encodes 4K on one processor, a frame in half a second and more. Electron with
  # Chrome's --enable-features=Vulkan copies each 4K frame in 240 ms, without it in 6, so it goes without
  HOST=/root/.space-film/electron
  mkdir -p $HOST.new
  apt-get install -y -qq --no-install-recommends ffmpeg && wait $ELECTRON_COMES &&
    python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' electron.zip $HOST.new || { stage "no encoder of the card's: Electron or ffmpeg did not come"; return; }
  mv $HOST.new/electron $HOST.new/electron-bin
  cat > $HOST.new/electron <<'E'
#!/bin/bash
if [ "$POD_GL" = 1 ]; then WAY="--use-gl=angle --use-angle=gl-egl"; else WAY="--use-angle=vulkan --disable-vulkan-surface"; fi
exec "$(dirname "$0")/electron-bin" --no-sandbox --ozone-platform=headless --headless $WAY --enable-gpu-rasterization "$@"
E
  chmod +x $HOST.new/electron $HOST.new/electron-bin $HOST.new/chrome*
  rm -f electron.zip
  # Laid whole: a film begun before this takes Chrome, one begun after takes the encoder, where the card gives one. A
  # host of several cards that hands the container any but its first refuses it ("unsupported device"), and Chrome encodes
  mv $HOST.new $HOST
  if ffmpeg -loglevel error -f lavfi -i color=black:s=256x256:r=30 -frames:v 1 -c:v h264_nvenc -f null - 2> /dev/null; then
    stage "the card's encoder"
  else
    stage "no encoder of the card's on this host: a film is encoded by the processor, some two frames of 4K a second"
  fi
}

# How long it may stand without a command: twice POD_IDLE before its first one, while its agents are briefed, and while a
# result stands that nobody has fetched (pod.mjs marks a fetched one `taken`), whose client may have lost its connection
idle_limit () {
  local JOB ANY=
  for JOB in jobs/*/; do
    [ -d "$JOB" ] || continue
    ANY=1
    if [ -f "$JOB/code" ] && [ ! -f "$JOB/taken" ]; then ANY=; break; fi
  done
  if [ "$ANY" ]; then echo "$POD_IDLE"; else echo $((2 * POD_IDLE)); fi
}

get_ready > pub/start.log 2>&1 &
while [ "$(date +%s)" -lt "$POD_UNTIL" ]; do
  if [ -f failed ]; then sleep 60; break; fi
  IDLE=$(($(date +%s) - $(stat -c %Y used)))
  if [ "$IDLE" -gt "$POD_IDLE" ] && [ "$IDLE" -gt "$(idle_limit)" ]; then stage "idle for $((IDLE / 60)) min"; break; fi
  sleep 5
done
stage end
