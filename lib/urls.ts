// Public site (intoroot.com) and app (app.intoroot.com) origins.
// Left empty, links stay relative and everything runs on one host.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? ''
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ''

export const appUrl = (path: string) => `${APP_URL}${path}`
export const siteUrl = (path = '/') => `${SITE_URL}${path}`

// Paths served by the app host. Everything else belongs to the public site.
export const APP_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth',
  '/logout',
  '/dashboard',
  '/onboarding',
  '/b', // public brief pages
  '/r', // public review pages
]

export const isAppPath = (pathname: string) =>
  APP_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
