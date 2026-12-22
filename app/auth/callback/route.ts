import { NextResponse, type NextRequest } from 'next/server'

// Legacy OAuth/email-confirm callback (Supabase). No longer used — auth is now
// handled by server actions. Kept so any old links redirect somewhere sensible.
export async function GET(request: NextRequest) {
  const url = request.nextUrl.clone()
  url.pathname = '/login'
  url.search = ''
  return NextResponse.redirect(url)
}
