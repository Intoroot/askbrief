import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/proxy-auth'
import { APP_URL, SITE_URL, isAppPath } from '@/lib/urls'

const appHost = APP_URL ? new URL(APP_URL).host : null

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // intoroot.com = public site, app.intoroot.com = the SaaS.
  // Skipped when NEXT_PUBLIC_APP_URL is unset (single-host mode), and for Next internals.
  // Locally, use intoroot.localhost for the site, not plain localhost: Next dev makes redirects
  // to its own origin relative, which would loop app.localhost back to itself.
  if (appHost && SITE_URL && !pathname.startsWith('/_')) {
    const onAppHost = request.headers.get('host') === appHost
    const appPath = isAppPath(pathname)

    if (!onAppHost && appPath) {
      return NextResponse.redirect(new URL(pathname + search, APP_URL))
    }
    if (onAppHost && pathname === '/') {
      return NextResponse.redirect(new URL('/dashboard', APP_URL))
    }
    if (onAppHost && !appPath) {
      return NextResponse.redirect(new URL(pathname + search, SITE_URL))
    }
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - b/<token>/files (uploads: Proxy would hold each file in memory)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!b/[^/]+/files$|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
