// The encoder the film server's browser gives its page (local_host.cjs loads this before the page;
// src/lib/frame_pack.ts declares it): ffmpeg with the graphics card's own H.264 encoder, or the processor's where the card gives none. A frame arrives as NV12, from
// the top row down; the sound, if any, ffmpeg reads from its address.
// The frames go over a local socket, not standard input: a pipe passes about 600 MB a second here, 48 frames of 4K, and
// a render into one took an eighth longer.
const { spawn } = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const net = require('node:net')

// Encoder effort, p1 the fastest to p7. On an RTX 3070 at a film's bitrate the picture is the same to the third decimal
// of SSIM from p1 to p7, and p1 renders no faster than p4: the encoder is not what holds a render
const PRESET = 'p4'
// The processor's encoder (SPACE_ENCODER, findLocalEncoder in space_mcp.mjs) is held to one quality, not one bitrate, so a film's first frames are as
// fine as the rest; its bits stay under the bitrate the card's would spend. 31 processors take 40 frames of 4K a second; eight steps under the browser's
// quantizer the finest shades of a globe's ground keep 98 hundredths of their contrast, at the same step 86
const PROCESSOR = process.env.SPACE_ENCODER === 'libx264'
const FINER = 8
// A file that takes the hash of each frame handed over, a line a frame, as scripts/resume_check.mjs asks
const FRAMES_TOLD = process.env.SPACE_FRAMES_TOLD
// The receive buffer ffmpeg asks the system for
const SOCKET_BYTES = 4 << 20

window.spaceEncoder = {
  place: PROCESSOR ? 'the processor' : 'the card',
  open (job) {
    const ffmpeg = process.env.SPACE_FFMPEG
    if (!ffmpeg) throw new Error('The film server named no ffmpeg (SPACE_FFMPEG)')

    let said = ''
    let left = null
    let child = null
    let socket = null
    let done
    const exited = new Promise(resolve => { done = resolve })
    const leave = state => {
      left ??= state
      done()
    }
    const failure = () => new Error(`ffmpeg stopped${left?.error ? `: ${left.error.message}` : left ? ` with code ${left.code}` : ''}${said.trim() ? `: ${said.trim().slice(0, 600)}` : ''}`)
    const start = from => {
      child = spawn(ffmpeg, [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'rawvideo', '-pix_fmt', 'nv12', '-s', `${job.width}x${job.height}`, '-r', String(job.fps), '-i', from,
        ...(job.audio ? ['-i', job.audio] : []),
        '-map', '0:v', ...(job.audio ? ['-map', '1:a', '-c:a', 'aac', '-b:a', String(job.audioBitrate)] : []),
        ...(PROCESSOR
          ? ['-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'high', '-crf', String(job.quantizer - FINER), '-maxrate', String(job.bitrate), '-bufsize', String(job.bitrate)]
          : ['-c:v', 'h264_nvenc', '-preset', PRESET, '-profile:v', 'high', '-rc', 'vbr', '-b:v', String(job.bitrate)]),
        // The processor's encoder puts key frames of its own at a cut and would count on from there
        '-g', String(job.keyFrames), ...(PROCESSOR ? ['-force_key_frames', `expr:not(mod(n,${job.keyFrames}))`] : []),
        // The colours as the page's shader made them: BT.709 in the video range, from sRGB (primaries 1, transfer 13,
        // matrix 1)
        '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1:video_full_range_flag=0',
        // No longer than the film, whatever the sound's length. faststart lays the one index at the start by moving all
        // that was written; a film taken away as it is encoded (SPACE_STREAM, pod.mjs), or one a stopped render goes on
        // from (job.fragments), is written in fragments, each
        // with an index of its own, so the file only grows. The header waits for the first fragment (delay_moov):
        // written before it (empty_moov), it holds no edit list, and the picture stands two frames later than its sound
        // A fragment is on the disk once it is whole, should the encoder be killed after it
        ...(job.fragments ? ['-flush_packets', '1'] : []),
        '-t', String(job.duration), '-movflags', job.fragments || process.env.SPACE_STREAM === '1' ? '+frag_keyframe+delay_moov+default_base_moof' : '+faststart',
        '-f', 'mp4', job.path
      ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
      child.stderr.on('data', chunk => { said += chunk })
      child.once('error', error => leave({ code: -1, error }))
      child.once('exit', code => leave({ code }))
    }

    // ffmpeg starts once its socket is open; the first frame waits for it to connect
    const joined = new Promise(resolve => {
      const server = net.createServer(connection => {
        server.close()
        socket = connection
        // A write to an encoder that has gone is told by its callback below
        socket.on('error', () => {})
        resolve()
      })
      server.once('error', error => leave({ code: -1, error }))
      server.listen(0, '127.0.0.1', () => start(`tcp://127.0.0.1:${server.address().port}?recv_buffer_size=${SOCKET_BYTES}`))
      void exited.then(() => server.close())
    })
    const ready = Promise.race([joined, exited])

    return {
      write: bytes => ready.then(() => new Promise((resolve, reject) => {
        if (left || !socket) return reject(failure())
        if (FRAMES_TOLD) fs.appendFileSync(FRAMES_TOLD, `${crypto.createHash('sha1').update(bytes).digest('hex')}\n`)
        socket.write(bytes, error => error ? exited.then(() => reject(failure())) : resolve())
      })),
      async close () {
        await ready
        socket?.end()
        await exited
        if (left.code !== 0) throw failure()
        return fs.statSync(job.path).size
      },
      cancel () {
        socket?.destroy()
        child?.kill()
        if (!job.fragments) void exited.then(() => fs.rmSync(job.path, { force: true }))
      }
    }
  }
}
