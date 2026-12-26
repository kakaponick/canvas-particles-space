// The film server's ffmpeg on this machine: SPACE_FFMPEG, ~/.space-film, or the PATH; undefined where there is none.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'

export const findFfmpeg = () => process.env.SPACE_FFMPEG ?? [path.join(os.homedir(), '.space-film'), ...(process.env.PATH ?? '').split(path.delimiter)]
  .map(dir => path.join(dir, `ffmpeg${process.platform === 'win32' ? '.exe' : ''}`)).find(file => fs.existsSync(file))
