import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { getUser } from '@/lib/auth'
import { Logo } from '@/components/brand/logo'
import { UserMenu } from './user-menu'
import { appUrl } from '@/lib/urls'

const navLinks = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#pricing', label: 'Pricing' },
]

async function AuthSlot() {
  // Per-request auth state: opt out of prerendering for this slot only.
  await connection()
  const user = await getUser()
  const email = user?.email ?? null

  return email ? (
    <UserMenu email={email} />
  ) : (
    <div className="flex items-center gap-2">
      <a href={appUrl('/login')} className="btn-secondary">
        Login
      </a>
      <a href={appUrl('/signup')} className="btn-primary hidden sm:inline-flex">
        Get started
      </a>
    </div>
  )
}

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto] items-center px-4 sm:px-6 md:grid-cols-3">
        <Logo />

        <nav aria-label="Main" className="hidden justify-center gap-8 md:flex">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-gray-600 hover:text-gray-900">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex justify-end">
          <Suspense fallback={<div className="h-9 w-20" aria-hidden />}>
            <AuthSlot />
          </Suspense>
        </div>
      </div>
    </header>
  )
}
