const NO_STORE = 'no-store'

export function jsonResponse(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': NO_STORE },
  })
}

function upstreamBase(): URL | null {
  const raw = process.env.PUBLIC_REPORT_API_BASE
  if (!raw) return null
  try {
    const url = new URL(raw)
    const isLocal = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if ((!isLocal && url.protocol !== 'https:') || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash) return null
    return url
  } catch {
    return null
  }
}

export function bearerFrom(request: Request): string | null {
  const header = request.headers.get('authorization')
  if (!header || header.length > 8199) return null
  const match = /^Bearer ([A-Za-z0-9\-_.]+)$/.exec(header.trim())
  return match ? match[1] : null
}

type ForwardOptions = {
  method: 'GET' | 'POST'
  /** Fixed upstream path; dynamic segments must already be validated and encoded. */
  path: string
  token?: string
  body?: unknown
  accept?: string
}

/**
 * Forwards an approved request to the Cloud Run backend. The origin comes only from
 * PUBLIC_REPORT_API_BASE and the upstream status code is preserved.
 */
export async function forward({ method, path, token, body, accept }: ForwardOptions) {
  const base = upstreamBase()
  if (!base) return jsonResponse({ error: 'backend_not_configured' }, 503)

  const url = new URL(path, base.origin)
  const headers: Record<string, string> = { Accept: accept ?? 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let upstream: Response
  try {
    upstream = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    return jsonResponse({ error: 'upstream_unavailable' }, 502)
  }

  const responseHeaders = new Headers({ 'Cache-Control': NO_STORE, 'X-Content-Type-Options': 'nosniff' })
  const contentType = upstream.headers.get('content-type')
  if (contentType) responseHeaders.set('Content-Type', contentType)
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
}
