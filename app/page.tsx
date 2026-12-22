import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'

// Self-hosted: no marketing landing page. Go straight to the app.
export const instant = false

export default async function Home() {
  await connection() // per-request (reads the session cookie); don't prerender
  const user = await getUser()
  redirect(user ? '/dashboard' : '/login')
}
