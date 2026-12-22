import 'server-only'
import { redirect } from 'next/navigation'
import { queryOne } from '@/lib/db'
import { getSession } from '@/lib/session'

export type User = { id: string; email: string; name: string; createdAt: string }

/** The signed-in user, or null. Verifies the session and loads the row from Postgres. */
export async function getUser(): Promise<User | null> {
  const session = await getSession()
  if (!session) return null
  const row = await queryOne<{ id: string; email: string; name: string; created_at: Date; password_changed_at: Date }>(
    'SELECT id, email, name, created_at, password_changed_at FROM users WHERE id = $1',
    [session.userId],
  )
  if (!row) return null
  if (session.iat && row.password_changed_at && session.iat < Math.floor(row.password_changed_at.getTime() / 1000)) {
    return null
  }
  return { id: row.id, email: row.email, name: row.name, createdAt: row.created_at.toISOString() }
}

/** Require a signed-in user; redirect to /login otherwise. Use in server components/actions. */
export async function requireUser(): Promise<User> {
  const user = await getUser()
  if (!user) redirect('/login')
  return user
}
