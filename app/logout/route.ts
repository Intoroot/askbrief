import { redirect } from 'next/navigation'
import { destroySession } from '@/lib/session'
import { siteUrl } from '@/lib/urls'

// POST-only logout to prevent CSRF via <img src="/logout"> or similar.
export async function POST() {
  await destroySession()
  redirect(siteUrl('/'))
}

// GET still works but redirects to login so bookmarks and typed URLs don't break.
export async function GET() {
  redirect('/login')
}
