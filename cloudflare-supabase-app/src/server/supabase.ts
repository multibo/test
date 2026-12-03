import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'
import { getRequest, setResponseHeaders } from '@tanstack/react-start/server'
import { env } from 'cloudflare:workers'

export function getSupabaseServerClient() {
  const request = getRequest()
  const responseHeaders = new Headers()

  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => parseCookieHeader(request.headers.get('Cookie') ?? ''),
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value, options } of cookiesToSet) {
          responseHeaders.append('Set-Cookie', serializeCookieHeader(name, value, options))
        }
        for (const [name, value] of Object.entries(cacheHeaders)) {
          responseHeaders.set(name, value)
        }
        setResponseHeaders(responseHeaders)
      },
    },
  })
}
