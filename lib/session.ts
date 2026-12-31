import 'server-only'
import { cookies, headers } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import { LOCAL_MODE, isLocalRequest } from '@/lib/local-mode'
import { getLocalUser } from '@/lib/server/local-user'

const COOKIE = 'briefkit_session'
const MAX_AGE = 60 * 60 * 24 * 30 // 30 days

export type SessionPayload = { userId: string; email: string; iat?: number }

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set. Generate one with: openssl rand -hex 32')
  if (s.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters (256 bits). Generate one with: openssl rand -hex 32')
  return new TextEncoder().encode(s)
}

async function sign(payload: SessionPayload): Promise<string> {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret())
}

/** Issue a session cookie for a user. */
const UNSAFE_DOMAINS = ['.trycloudflare.com', '.ngrok.io', '.ngrok-free.app', '.loca.lt', '.localhost.run']

function cookieDomain(): string | undefined {
  const d = process.env.COOKIE_DOMAIN || process.env.NEXT_PUBLIC_COOKIE_DOMAIN
  if (!d) return undefined
  if (UNSAFE_DOMAINS.some((u) => d.endsWith(u))) return undefined
  return d
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await sign(payload)
  const store = await cookies()
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
    domain: cookieDomain(),
  })
}

/**
 * Read and verify the session from the cookie store, or null.
 * In local mode there is no login: this computer is the owner, and everyone else is nobody, even with a cookie.
 */
export async function getSession(): Promise<SessionPayload | null> {
  if (LOCAL_MODE) {
    if (!isLocalRequest(await headers())) return null
    const user = await getLocalUser()
    return { userId: user.id, email: user.email }
  }
  const store = await cookies()
  const token = store.get(COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    if (!payload.sub) return null
    return { userId: payload.sub, email: String(payload.email ?? ''), iat: payload.iat }
  } catch {
    return null
  }
}

/** Verify a session token string directly (used by Proxy, which has no cookies() store). */
export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    if (!payload.sub) return null
    return { userId: payload.sub, email: String(payload.email ?? ''), iat: payload.iat }
  } catch {
    return null
  }
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  store.set(COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

export const SESSION_COOKIE = COOKIE
