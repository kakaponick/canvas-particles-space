// What the site answers with other than a file as it stands; every other address is a file, served without this worker
// (wrangler.jsonc, "run_worker_first"). The files' headers are public/_headers'

// The short hash, as pack_first.mjs names its files by it, of the script the browser holds and can unpack another from.
// Cloudflare hands both headers on while the zone's shared_dictionary_mode is "passthrough"
function heldBy (request) {
  if (!/\bdcb\b/.test(request.cf?.clientAcceptEncoding ?? '')) return null
  const [, hash] = /^:([\w+/]{43}=):$/.exec(request.headers.get('available-dictionary') ?? '') ?? []
  return hash ? Array.from(atob(hash).slice(0, 8), byte => byte.charCodeAt(0).toString(16).padStart(2, '0')).join('') : null
}

export default {
  async fetch (request, env) {
    const url = new URL(request.url)
    // The first script and the base it is packed against, both packed beforehand (scripts/pack_first.mjs): as a
    // difference from the one of them the browser says it holds, else whole. A reader that takes no brotli gets it from
    // Cloudflare unpacked. With no packed file beside it, the script itself
    if (url.pathname.startsWith('/assets/first-') && request.method === 'GET') {
      const held = heldBy(request)
      const difference = held && await env.ASSETS.fetch(new URL(`${url.pathname}.${held}.dcb`, url))
      // A base is worth a visitor's line as a difference alone
      if (!difference?.ok && url.pathname.endsWith('.base')) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
      const packed = difference?.ok ? difference : await env.ASSETS.fetch(new URL(`${url.pathname}.br`, url))
      const etag = packed.headers.get('etag') ?? ''
      if (packed.ok) {
        const headers = {
          'access-control-allow-origin': '*',
          'cache-control': 'public, max-age=31536000, immutable',
          etag,
          // Of the scripts a browser holds it names the one whose pattern is the longest: the base for a script, and the
          // script just read for the base, which no pattern but a script's takes in
          'use-as-dictionary': `match="/assets/first-*${url.pathname.endsWith('.base') ? '.js' : ''}"`,
          vary: 'Accept-Encoding, Available-Dictionary'
        }
        if (etag && request.headers.get('if-none-match')?.replaceAll('W/', '').includes(etag)) return new Response(null, { status: 304, headers })
        return new Response(packed.body, {
          encodeBody: 'manual',
          headers: { ...headers, 'content-encoding': packed === difference ? 'dcb' : 'br', 'content-type': 'text/javascript' }
        })
      }
    }
    // The page's address answers an agent that asks for text/markdown with public/index.md, and everyone else with the
    // page (docs/settings.md, "public/index.md is the door for agents")
    if (url.pathname === '/' && /text\/markdown/.test(request.headers.get('accept') ?? '')) url.pathname = '/index.md'
    const answer = await env.ASSETS.fetch(new Request(url, request))
    // An address with no file comes here too. For a minute and a half of a deploy a server may not have a new file yet: kept as
    // long as the file itself would be, its absence would break the page for that visitor for a year
    if (answer.status !== 404) return answer
    const headers = new Headers(answer.headers)
    headers.set('cache-control', 'no-store')
    return new Response(answer.body, { status: 404, headers })
  }
}
