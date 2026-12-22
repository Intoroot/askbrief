import { NextResponse, type NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const COOKIE = 'briefkit_session'

// Routes reachable while signed out (landing + auth + public pages).
const publicPaths = [
  '/login', '/signup', '/forgot-password', '/reset-password', '/auth', '/logout',
  '/b/', '/r/', // public brief + client-review pages
  '/help', '/contact', '/privacy', '/terms', '/cookies',
]

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set')
  if (s.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters')
  return new TextEncoder().encode(s)
}

async function isAuthed(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE)?.value
  if (!token) return false
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    return !!payload.sub
  } catch {
    return false
  }
}

/**
 * Optimistic auth gate (Next.js Proxy). Redirects anonymous users to /login and
 * signed-in users away from the auth pages. Real authorization still happens in
 * Server Components and Server Actions — Proxy is only a fast first check.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl
  const authed = await isAuthed(request)

  if (!authed && pathname !== '/' && !publicPaths.some((p) => pathname.startsWith(p))) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (authed && (pathname === '/login' || pathname === '/signup')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return NextResponse.next({ request })
}
