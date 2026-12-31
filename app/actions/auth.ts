'use server'

import { randomBytes, createHash } from 'crypto'
import { redirect } from 'next/navigation'
import { query, queryOne } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/password'
import { createSession, destroySession, getSession } from '@/lib/session'
import { createDefaultWorkspace } from '@/lib/server/workspace'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/client-ip'
import { LOCAL_MODE } from '@/lib/local-mode'

const NO_ACCOUNTS = 'Accounts are off in local mode.'
const MIN_PASSWORD = 8
const MAX_PASSWORD = 128
const emailOk = (e: string) => /^[^\s@\x00-\x1f\x7f-\x9f]+@[^\s@\x00-\x1f\x7f-\x9f]+\.[^\s@\x00-\x1f\x7f-\x9f]+$/.test(e) && !/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/.test(e)

export type AuthResult = { error?: string } | undefined

/** Create an account, sign in, and go to onboarding. Generic errors never reveal if an email exists. */
export async function signUp(formData: FormData): Promise<AuthResult> {
  if (LOCAL_MODE) return { error: NO_ACCOUNTS }
  const ip = await getClientIp()
  const { ok: allowed } = rateLimit(`signup:${ip}`, 5, 15 * 60 * 1000)
  if (!allowed) return { error: 'Too many attempts. Please wait a few minutes.' }

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')

  if (!emailOk(email)) return { error: 'Enter a valid email address.' }
  if (password.length < MIN_PASSWORD) return { error: `Password must be at least ${MIN_PASSWORD} characters.` }
  if (password.length > MAX_PASSWORD) return { error: `Password must be at most ${MAX_PASSWORD} characters.` }

  const [existing, password_hash] = await Promise.all([
    queryOne<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]),
    hashPassword(password),
  ])
  if (existing) return { error: 'Could not create your account. Please try again.' }
  let row: { id: string } | null
  try {
    row = await queryOne<{ id: string }>(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
      [email, password_hash],
    )
  } catch (e: unknown) {
    if ((e as { code?: string }).code === '23505') return { error: 'Could not create your account. Please try again.' }
    throw e
  }
  if (!row) return { error: 'Could not create your account. Please try again.' }

  await createDefaultWorkspace(row.id)
  await createSession({ userId: row.id, email })
  redirect('/onboarding')
}

/** Sign in. Returns a generic error on any failure (never reveals which field was wrong). */
export async function signIn(formData: FormData): Promise<AuthResult> {
  if (LOCAL_MODE) return { error: NO_ACCOUNTS }
  const ip = await getClientIp()
  const { ok: allowed } = rateLimit(`login:${ip}`, 10, 15 * 60 * 1000)
  if (!allowed) return { error: 'Too many login attempts. Please wait a few minutes.' }

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  if (password.length > MAX_PASSWORD) return { error: 'Invalid email or password.' }

  const user = await queryOne<{ id: string; password_hash: string }>(
    'SELECT id, password_hash FROM users WHERE email = $1',
    [email],
  )
  // Always run bcrypt to prevent timing-based user enumeration.
  const DUMMY_HASH = '$2b$10$c6J0rV3PrF0d/W6cNcHZ7uj2fV/DZK4.NL9wD1jRv0LpQX6kOpxfO'
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !ok) return { error: 'Invalid email or password.' }

  await createSession({ userId: user.id, email })
  redirect('/dashboard')
}

export async function signOut(): Promise<void> {
  await destroySession()
  redirect('/login')
}

export async function signOutEverywhere(): Promise<void> {
  const session = await getSession()
  if (session) {
    await query('UPDATE users SET password_changed_at = now() WHERE id = $1', [session.userId])
  }
  await destroySession()
  redirect('/login')
}

/** Always returns success (never reveals whether the email exists). Logs the reset link when SMTP is unset. */
export async function requestPasswordReset(formData: FormData): Promise<{ ok: true }> {
  if (LOCAL_MODE) return { ok: true }
  const ip = await getClientIp()
  const { ok: allowed } = rateLimit(`reset:${ip}`, 3, 15 * 60 * 1000)
  if (!allowed) return { ok: true }

  // Clean up expired/used tokens on each request to prevent unbounded growth.
  await query('DELETE FROM password_reset_tokens WHERE used = true OR expires_at < now()')

  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const user = await queryOne<{ id: string }>('SELECT id FROM users WHERE email = $1', [email])
  if (user) {
    const raw = randomBytes(32).toString('hex')
    const token_hash = createHash('sha256').update(raw).digest('hex')
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour
    await query(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, token_hash, expires],
    )
    const base = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || ''
    const link = `${base}/reset-password?token=${raw}`
    // TODO: send via SMTP when configured.
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[password-reset] ${email}: ${link}`)
    } else {
      console.log('[password-reset] reset link generated')
    }
  }
  return { ok: true }
}

export async function resetPassword(formData: FormData): Promise<AuthResult> {
  if (LOCAL_MODE) return { error: NO_ACCOUNTS }
  const token = String(formData.get('token') ?? '')
  const password = String(formData.get('password') ?? '')
  if (password.length < MIN_PASSWORD) return { error: `Password must be at least ${MIN_PASSWORD} characters.` }
  if (password.length > MAX_PASSWORD) return { error: `Password must be at most ${MAX_PASSWORD} characters.` }
  if (!token) return { error: 'This reset link is invalid or has expired.' }

  const token_hash = createHash('sha256').update(token).digest('hex')
  const row = await queryOne<{ user_id: string }>(
    `UPDATE password_reset_tokens SET used = true
     WHERE token_hash = $1 AND used = false AND expires_at > now()
     RETURNING user_id`,
    [token_hash],
  )
  if (!row) return { error: 'This reset link is invalid or has expired.' }

  const password_hash = await hashPassword(password)
  await query('UPDATE users SET password_hash = $1, password_changed_at = now() WHERE id = $2', [password_hash, row.user_id])
  redirect('/login')
}

/** Used by the dashboard layout to bounce unauthenticated users. */
export async function currentUserId(): Promise<string | null> {
  const s = await getSession()
  return s?.userId ?? null
}

/** Change the signed-in user's password after re-verifying the current one. */
export async function changePassword(formData: FormData): Promise<{ ok?: true; error?: string }> {
  if (LOCAL_MODE) return { error: NO_ACCOUNTS }
  const session = await getSession()
  if (!session) return { error: 'You are not signed in.' }
  const current = String(formData.get('current') ?? '')
  const next = String(formData.get('next') ?? '')
  if (current.length > MAX_PASSWORD) return { error: 'Your current password is incorrect.' }
  if (next.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` }
  if (next.length > MAX_PASSWORD) return { error: `Use at most ${MAX_PASSWORD} characters.` }

  const user = await queryOne<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [session.userId])
  if (!user || !(await verifyPassword(current, user.password_hash))) return { error: 'Your current password is incorrect.' }

  await query('UPDATE users SET password_hash = $1, password_changed_at = now() WHERE id = $2', [await hashPassword(next), session.userId])
  await createSession({ userId: session.userId, email: session.email })
  return { ok: true }
}

/** Change the signed-in user's email after re-verifying the password. */
export async function changeEmail(formData: FormData): Promise<{ ok?: true; error?: string }> {
  if (LOCAL_MODE) return { error: NO_ACCOUNTS }
  const session = await getSession()
  if (!session) return { error: 'You are not signed in.' }
  const password = String(formData.get('password') ?? '')
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  if (!emailOk(email)) return { error: 'Enter a valid email address.' }
  if (password.length > MAX_PASSWORD) return { error: 'Your password is incorrect.' }

  const user = await queryOne<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [session.userId])
  if (!user || !(await verifyPassword(password, user.password_hash))) return { error: 'Your password is incorrect.' }

  const taken = await queryOne<{ id: string }>('SELECT id FROM users WHERE email = $1 AND id <> $2', [email, session.userId])
  if (taken) return { error: 'Could not update your email. Please try a different address.' }

  try {
    await query('UPDATE users SET email = $1 WHERE id = $2', [email, session.userId])
  } catch (e: unknown) {
    if ((e as { code?: string }).code === '23505') return { error: 'Could not update your email. Please try a different address.' }
    throw e
  }
  await createSession({ userId: session.userId, email }) // refresh cookie with new email
  return { ok: true }
}
