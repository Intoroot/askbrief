import 'server-only'
import { query, queryOne } from '@/lib/db'

const NEW_USER = 'owner@localhost'

/** The account local mode uses: LOCAL_USER if set, else the oldest one. Created on first use. */
export async function getLocalUser(): Promise<{ id: string; email: string }> {
  const chosen = process.env.LOCAL_USER?.trim().toLowerCase()
  if (chosen) {
    const user = await queryOne<{ id: string; email: string }>('SELECT id, email FROM users WHERE lower(email) = $1', [chosen])
    if (!user) throw new Error(`LOCAL_USER is set to ${chosen}, but there is no account with that email.`)
    return user
  }
  const oldest = () => queryOne<{ id: string; email: string }>('SELECT id, email FROM users ORDER BY created_at, id LIMIT 1')
  const user = await oldest()
  if (user) return user
  // "!" is not a valid password hash, so nobody can sign in to this account with a password.
  await query(`INSERT INTO users (email, password_hash) VALUES ($1, '!') ON CONFLICT DO NOTHING`, [NEW_USER])
  return (await oldest())!
}
