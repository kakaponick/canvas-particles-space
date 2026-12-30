// The page's address answers an agent that asks for text/markdown with public/index.md, and everyone else with the page
// (docs/settings.md, "public/index.md is the door for agents"). The headers of both are public/_headers'
export default {
  fetch (request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/' && /text\/markdown/.test(request.headers.get('accept') ?? '')) url.pathname = '/index.md'
    return env.ASSETS.fetch(new Request(url, request))
  }
}
