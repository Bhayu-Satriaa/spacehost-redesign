// SpaceHost dashboard on Cloudflare Pages: the pages come from this folder,
// /api and /v1 passed on to the SumoRouter backend.
// BACKEND_URL can be set in the Pages project; otherwise this address is used.
const DEFAULT_BACKEND = 'https://ai.spacehost.co.id'
const HEAD_SLOT = '<!--# include virtual="/api/branding/head" -->'
const FALLBACK_HEAD =
  '<title>API AI Indonesia — Satu API Key untuk 50+ Model AI | SpaceHost</title>' +
  '<meta name="description" content="Gateway API AI untuk developer Indonesia. Satu API key untuk GPT, Claude, Gemini, DeepSeek, dan Qwen. Kompatibel OpenAI, bayar per token, ada model gratis." />' +
  '<link rel="icon" href="/favicon.png" />'
// Scanner requests (.env, .git, *.php ...): never passed on, the backend bans the sender's IP.
const SCANNER = /\/\.(?!well-known\/)|\.(php|sql|bak|ini)$/i
// Blog and SEO pages are not in this folder; they stay on the main site.
const MAIN_SITE = 'https://spacehost.co.id'
const ON_MAIN_SITE = /^\/(blog|model|collections|privacy|api-ai-gratis-indonesia|api-deepseek-indonesia)(\/|$)/
// A missing file here is a 404, not the dashboard.
const FILES = /^\/(assets\/|robots\.txt$|sitemap\.xml$)/
const CSP =
  "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self' https://challenges.cloudflare.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"

const backendOf = (env) => (env.BACKEND_URL || DEFAULT_BACKEND).trim().replace(/\/+$/, '')
const notFound = () => new Response('404 Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })

function proxy(request, env, url) {
  const headers = new Headers(request.headers)
  headers.delete('host')
  const ip = request.headers.get('cf-connecting-ip')
  if (ip) {
    headers.set('x-real-ip', ip)
    headers.set('x-forwarded-for', ip)
  }
  headers.set('x-forwarded-host', url.host)
  headers.set('x-forwarded-proto', 'https')
  // Bodies are streamed both ways, so chat answers arrive as they are made.
  return fetch(backendOf(env) + url.pathname + url.search, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
    redirect: 'manual',
  }).catch(() => Response.json({ error: { message: 'Backend tidak bisa dihubungi', type: 'bad_gateway' } }, { status: 502 }))
}

/** Title, description and icon from the admin settings; built-in ones if the backend is slow or away. */
async function brandingHead(env) {
  try {
    const res = await fetch(backendOf(env) + '/api/branding/head', {
      signal: AbortSignal.timeout(3000),
      cf: { cacheTtlByStatus: { '200-299': 60, '300-599': 0 }, cacheEverything: true },
    })
    const text = res.ok ? await res.text() : ''
    if (text.includes('<title')) return text
  } catch {
    // Fall through: the page must open even without the backend.
  }
  return FALLBACK_HEAD
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname
    let decoded = path
    try {
      decoded = decodeURIComponent(path)
    } catch {
      return notFound()
    }
    if (SCANNER.test(decoded)) return notFound()
    if (path.startsWith('/api/') || path.startsWith('/v1/')) return proxy(request, env, url)

    if (ON_MAIN_SITE.test(path)) {
      // On the main domain itself this would loop.
      return url.hostname === 'spacehost.co.id' ? notFound() : Response.redirect(MAIN_SITE + path + url.search, 302)
    }

    const res = await env.ASSETS.fetch(request)
    const headers = new Headers(res.headers)
    headers.set('x-content-type-options', 'nosniff')
    // The *.pages.dev copy must not compete with the real domain in Google.
    if (url.hostname.endsWith('.pages.dev')) headers.set('x-robots-tag', 'noindex')
    const isHtml = (headers.get('content-type') || '').includes('text/html')
    if (!isHtml) {
      if (path.startsWith('/assets/') && res.ok) headers.set('cache-control', 'public, max-age=31536000, immutable')
      return new Response(res.body, { status: res.status, headers })
    }

    // HEAD has no body to look at: decide by path only.
    const html = request.method === 'HEAD' || !res.ok ? null : await res.text()
    if (html === null) return new Response(res.body, { status: res.status, headers })
    if (!html.includes(HEAD_SLOT)) return new Response(html, { status: res.status, headers })
    if (FILES.test(path)) return notFound()

    headers.delete('etag')
    headers.delete('content-length')
    headers.set('cache-control', 'no-cache')
    headers.set('referrer-policy', 'strict-origin-when-cross-origin')
    headers.set('x-frame-options', 'DENY')
    headers.set('content-security-policy', CSP)
    headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains')
    headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()')
    const head = await brandingHead(env)
    return new Response(html.replace(HEAD_SLOT, () => head), { status: 200, headers })
  },
}
