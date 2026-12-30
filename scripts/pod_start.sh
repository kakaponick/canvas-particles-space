#!/bin/bash
# The start of a rented pod that draws for this repository: scripts/pod.mjs rents it and hands it this file.
# - This process is the pod: as it ends, Runpod deletes the pod (restarts.terminateOnExit), with no key and no network
#   of the pod's own. Another provider's machine ends itself by what END_B64 holds: `prove_end` before anything is laid
#   in, `over_budget` as it runs, `end_machine` for its end (pod_vast_end.sh).
# - It ends at POD_UNTIL (epoch seconds), after POD_IDLE seconds without a command (idle_limit), once its dollars are
#   spent, or a minute after its start failed.
# - Port 8080 serves the stages and the start's log.
W=/w
mkdir -p $W/pub $W/at $W/dist /root/.ssh /run/sshd
cd $W || exit 1
touch used
stage () { echo "$(date +%s) $*" >> $W/pub/stages.txt; }
# A host may start the process again in the same machine. Before the pod was ready it begins anew; after that the commands
# it had are lost, and nobody waits for it
OVER= ANEW=
if grep -q ' ready$' pub/stages.txt 2> /dev/null; then
  OVER=1
  stage 'started again by its host once ready: its commands are lost'
elif [ "$(grep -c ' started again' pub/stages.txt 2> /dev/null)" = 3 ]; then
  OVER=1
  stage 'started again by its host for the fourth time'
elif [ -s pub/stages.txt ]; then
  ANEW=1
  rm -rf repo.git failed
  stage 'started again by its host, from the beginning'
fi
prove_end () { :; }
over_budget () { false; }
end_machine () { :; }
[ -n "$END_B64" ] && eval "$(echo "$END_B64" | base64 -d | gunzip)"
fail () { stage "failed: $*"; touch $W/failed; exit 1; }
(cd pub && exec python3 -m http.server 8080) > /dev/null 2>&1 &

get_ready () {
  export DEBIAN_FRONTEND=noninteractive
  WHY=$(prove_end) || fail "$WHY"
  stage packages
  [ "$ANEW" ] && dpkg --configure -a
  echo "$POD_KEY" > /root/.ssh/authorized_keys
  chmod 700 /root/.ssh && chmod 600 /root/.ssh/authorized_keys
  # These come while apt-get reads its lists, each from another server; git is the image's. The clone is whole, some
  # seconds more than its last commit alone: a push to a shallow clone takes every older commit for one the pod holds,
  # sends nothing of it, and is refused ("unresolved deltas", "missing necessary objects")
  git clone -q --bare "$REPO" repo.git & REPO_COMES=$!
  curl -sSfLo chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb & CHROME=$!
  curl -sSfLo node.tar.xz "https://nodejs.org/dist/$NODE/node-$NODE-linux-x64.tar.xz" & NODE_COMES=$!
  curl -sSfLo electron.zip "https://github.com/electron/electron/releases/download/v$ELECTRON/electron-v$ELECTRON-linux-x64.zip" & ELECTRON_COMES=$!
  apt-get update -qq || fail "the system's lists"
  wait $CHROME || fail chrome
  apt-get install -y -qq ./chrome.deb openssh-server git xz-utils procps strace libvulkan1 vulkan-tools libegl1 libgl1 libglx0 libxext6 libx11-6 || fail packages
  rm chrome.deb
  /usr/sbin/sshd -o PasswordAuthentication=no -o PermitRootLogin=prohibit-password || fail sshd
  stage node
  wait $NODE_COMES && tar -xJf node.tar.xz -C /usr/local --strip-components=1 && rm node.tar.xz || fail node
  npm install -g --silent "pnpm@$PNPM" || fail pnpm

  # The driver's graphics half comes by NVIDIA_DRIVER_CAPABILITIES=all; where a host leaves it out, it is laid in from
  # NVIDIA's package of the same version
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
  # On some hosts of many cards the modeset node never opens, and all that asks for Vulkan stands at it: with the node gone
  # the driver does without
  timeout 5 bash -c 'exec 3<> /dev/nvidia-modeset' 2> /dev/null
  [ $? = 124 ] && mv /dev/nvidia-modeset /dev/away && stage "its modeset node does not open: hidden"
  # And on some the driver's GLX library, which its Vulkan file names, tells of no card where no display is: its EGL one does
  if ! timeout 20 vulkaninfo --summary 2> /dev/null | grep -q 'deviceName.*NVIDIA'; then
    mkdir -p /usr/share/vulkan/icd.d
    echo '{"file_format_version": "1.0.1", "ICD": {"library_path": "libEGL_nvidia.so.0", "api_version": "1.3.0"}}' > /usr/share/vulkan/icd.d/nvidia_egl_icd.json
    stage "Vulkan by the driver's EGL library"
  fi
  # Chrome where every script of the repository looks for it (CHROME_PATH, pod_run.sh); by Vulkan, since OpenGL builds
  # the scene for a minute
  cat > /usr/local/bin/chrome-card <<'E'
#!/bin/bash
exec /usr/bin/google-chrome --no-sandbox --use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface "$@"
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
  CARD=$(timeout 60 chrome-card --headless=new --ignore-gpu-blocklist --enable-gpu --dump-dom "file://$W/card.html" 2> chrome.err | grep -o 'drawn by [^<]*' | tail -1)
  case "$CARD" in *NVIDIA*) stage "$CARD" ;; *) tell_card; fail "Chrome does not see the card: ${CARD:-no answer}" ;; esac

  stage repository
  wait $REPO_COMES || fail repository
  # Idle time counts from here
  touch used
  stage ready
  # The pod already takes commands while these two come
  encoder
  # What a reference is counted with
  python3 -m pip install -q --root-user-action=ignore numpy scipy numba sympy mpmath pillow && stage "Python's libraries" || stage "no Python's libraries"
}

# What a card that does not draw is judged by, at the log's end, which pod.mjs prints
tell_card () {
  echo 'the card:'
  nvidia-smi --query-gpu=name,driver_version,pci.bus_id --format=csv,noheader
  echo "its host's cards: $(ls /proc/driver/nvidia/gpus | wc -l); nodes: $(ls /dev | grep -E 'nvidia|^dri$' | tr '\n' ' ')"
  echo "libraries: $(ldconfig -p | grep -oE 'lib(GLX_nvidia|EGL_nvidia|nvidia-(glcore|eglcore|glvkspirv|gpucomp))\.so\S*' | sort -u | tr '\n' ' ')"
  echo "Vulkan's files: $(ls /etc/vulkan/icd.d/*nvidia* /usr/share/vulkan/icd.d/*nvidia* 2> /dev/null | tr '\n' ' ')"
  timeout 20 vulkaninfo --summary 2>&1 | grep -E 'deviceName|driverInfo|ERROR' || echo 'vulkaninfo tells of no card'
  grep -iE 'vulkan|gpu|angle' chrome.err | cut -c1-200 | tail -4
}

encoder () {
  # The card's own H.264 encoder, by Electron and ffmpeg where the film server looks for them (findLocalEncoder in
  # mcp/studio.mjs): Chrome on Linux encodes 4K on one processor, a frame in half a second and more. Electron goes
  # without Chrome's --enable-features=Vulkan: with it a frame goes through the processor's memory each time it passes between WebGL
  # and a 2D canvas, 41 ms a frame at 1080p and 265 in 4K, without it 0.3 and 0.5 (RTX A4000). Nor has it --in-process-gpu, by
  # which a film gains nothing (1080p and 4K, one and four at once). What its canvas needs beside is the film server's to say
  # (SMOOTHED_BY_SHARE in mcp/studio.mjs)
  HOST=/root/.space-film/electron
  mkdir -p $HOST.new
  apt-get install -y -qq --no-install-recommends ffmpeg && wait $ELECTRON_COMES &&
    python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' electron.zip $HOST.new || { stage "no encoder of the card's: Electron or ffmpeg did not come"; return; }
  mv $HOST.new/electron $HOST.new/electron-bin
  cat > $HOST.new/electron <<'E'
#!/bin/bash
exec "$(dirname "$0")/electron-bin" --no-sandbox --ozone-platform=headless --headless --use-angle=vulkan --disable-vulkan-surface --enable-gpu-rasterization "$@"
E
  chmod +x $HOST.new/electron $HOST.new/electron-bin $HOST.new/chrome*
  rm -f electron.zip
  # Laid whole: a film begun before this takes Chrome, one begun after takes the encoder, where the card gives one. A
  # host of several cards that hands the container any but its first refuses it ("unsupported device"), and ffmpeg takes the processor
  mv $HOST.new $HOST
  if ffmpeg -loglevel error -f lavfi -i color=black:s=256x256:r=30 -frames:v 1 -c:v h264_nvenc -f null - 2> /dev/null; then
    stage "the card's encoder"
  else
    stage "no encoder of the card's on this host: a film is encoded by the processor, 40 frames of 4K a second on 31 of them"
  fi
}

# How long it may stand without a command: twice POD_IDLE before its first one, while its agents are briefed, and while
# a result nobody has fetched stands (pod.mjs marks a fetched one `taken`): its client may have lost its connection
idle_limit () {
  local JOB ANY=
  for JOB in jobs/*/; do
    [ -d "$JOB" ] || continue
    # The pod's own (warm_up.mjs), no agent's command
    [ -f "$JOB/warm-up" ] && continue
    ANY=1
    if [ -f "$JOB/code" ] && [ ! -f "$JOB/taken" ]; then ANY=; break; fi
  done
  if [ "$ANY" ]; then echo "$POD_IDLE"; else echo $((2 * POD_IDLE)); fi
}

[ -z "$OVER" ] && get_ready > pub/start.log 2>&1 &
while [ -z "$OVER" ] && [ "$(date +%s)" -lt "$POD_UNTIL" ]; do
  if [ -f failed ]; then sleep 60; break; fi
  if over_budget; then stage "its dollars are spent"; break; fi
  IDLE=$(($(date +%s) - $(stat -c %Y used)))
  if [ "$IDLE" -gt "$POD_IDLE" ] && [ "$IDLE" -gt "$(idle_limit)" ]; then stage "idle for $((IDLE / 60)) min"; break; fi
  sleep 5
done
stage end
end_machine
