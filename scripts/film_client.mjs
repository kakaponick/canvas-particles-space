// The film server (mcp/space_mcp.mjs) driven from a script of this folder that draws many films under one turn of the
// machine it holds itself (gates.mjs, fuzz.mjs): the server draws at once, the wait being the script's own.
//
//   const films = startFilms(root)
//   await films.open()                                  the browser started and the page loaded, before the turn is asked for
//   const { image, tiles, text } = await films.preview({ film, at: [2], still: true })
//   await films.close()
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { spawn } from 'node:child_process'

const LEAVES_MS = 15_000

export function startFilms (root) {
  const server = spawn(process.execPath, [path.join(root, 'mcp', 'space_mcp.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, SPACE_TURN_HELD: '1' } })
  const gone = new Promise(resolve => server.once('exit', resolve))
  const waiting = new Map()
  // Progress listeners by token
  const hearing = new Map()
  let nextId = 1
  readline.createInterface({ input: server.stdout }).on('line', line => {
    const message = JSON.parse(line)
    if (message.method === 'notifications/progress') return hearing.get(message.params.progressToken)?.(message.params.message)
    waiting.get(message.id)?.resolve(message)
    waiting.delete(message.id)
  })
  void gone.then(() => {
    for (const { reject } of waiting.values()) reject(new Error('The film server stopped before it answered'))
    waiting.clear()
  })
  const call = async (method, params) => {
    const reply = await new Promise((resolve, reject) => {
      const id = nextId++
      waiting.set(id, { resolve, reject })
      server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
    })
    if (reply.error) throw new Error(reply.error.message)
    return reply.result
  }
  return {
    open: async () => {
      await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'film-client', version: '1' } })
      await call('space/open', {})
    },
    // A preview's picture (base64), its frames in numbers and its text; what the server refuses is thrown. `hear` is
    // told its progress in words, once a second: "preparing" while the shaders compile, then the frames
    preview: async (args, hear) => {
      const token = `preview ${nextId}`
      if (hear) hearing.set(token, hear)
      const { content, isError, structuredContent } = await call('tools/call', { name: 'space_preview', arguments: args, ...(hear ? { _meta: { progressToken: token } } : {}) })
        .finally(() => hearing.delete(token))
      const text = content.filter(part => part.type === 'text').map(part => part.text).join('\n')
      if (isError) throw new Error(text)
      return { image: content.find(part => part.type === 'image').data, tiles: structuredContent.tiles, text }
    },
    // A film cut in parts for so many cards (src/lib/film_parts.ts)
    parts: async args => {
      const { content, isError } = await call('tools/call', { name: 'space_parts', arguments: args })
      if (isError) throw new Error(content[0].text)
      return JSON.parse(content[0].text)
    },
    // Closing its input is how the server is told to leave: it closes its browser and keeps the shaders it compiled
    close: async () => {
      server.stdin.end()
      let timer
      await Promise.race([gone, new Promise(resolve => { timer = setTimeout(resolve, LEAVES_MS) })])
      clearTimeout(timer)
      server.kill()
    }
  }
}
