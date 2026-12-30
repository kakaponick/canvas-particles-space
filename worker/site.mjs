// What the site answers with other than a file as it stands; every other address is a file, served without this worker
// (wrangler.jsonc, "run_worker_first"). The files' headers are public/_headers'
export default {
  async fetch (request, env) {
    const url = new URL(request.url)
    // The first script, packed beforehand (scripts/pack_first.mjs); a reader that takes no brotli gets it from
    // Cloudflare unpacked. With no packed file beside it, the script itself
    if (url.pathname.startsWith('/assets/first-') && request.method === 'GET') {
      const packed = await env.ASSETS.fetch(new URL(`${url.pathname}.br`, url))
      const etag = packed.headers.get('etag') ?? ''
      if (packed.ok) {
        const headers = {
          'access-control-allow-origin': '*',
          'cache-control': 'public, max-age=31536000, immutable',
          etag
        }
        if (etag && request.headers.get('if-none-match')?.replaceAll('W/', '').includes(etag)) return new Response(null, { status: 304, headers })
        return new Response(packed.body, {
          encodeBody: 'manual',
          headers: { ...headers, 'content-encoding': 'br', 'content-type': 'text/javascript' }
        })
      }
    }
    // The page's address answers an agent that asks for text/markdown with public/index.md, and everyone else with the
    // page (docs/settings.md, "public/index.md is the door for agents")
    if (url.pathname === '/' && /text\/markdown/.test(request.headers.get('accept') ?? '')) url.pathname = '/index.md'
    const answer = await env.ASSETS.fetch(new Request(url, request))
    // An address with no file comes here too. For some seconds of a deploy a server may not have a new file yet: kept as
    // long as the file itself would be, its absence would break the page for that visitor for a year
    if (answer.status !== 404) return answer
    const headers = new Headers(answer.headers)
    headers.set('cache-control', 'no-store')
    return new Response(answer.body, { status: 404, headers })
  }
}
