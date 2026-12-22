'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck, CircleHelp, LogOut, Settings } from 'lucide-react'
import { useUser } from './user-context'

const itemClass =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-app-text transition hover:bg-app-hover focus-visible:bg-app-hover focus-visible:outline-none'

export function AccountMenu() {
  const { email } = useUser()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)
  const initial = email.charAt(0) || '?'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-strong text-sm font-semibold uppercase text-white ring-2 ring-app-line ring-offset-2 ring-offset-app transition hover:ring-accent focus-visible:outline-none focus-visible:ring-accent"
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-app-line bg-app-raised p-2 shadow-xl shadow-black/10"
        >
          <div className="flex items-center gap-3 rounded-xl border border-app-line bg-app-card p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-app-text">{email}</p>
              <p className="text-xs text-app-muted">Self-hosted</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-strong text-base font-semibold uppercase text-white">
              {initial}
            </span>
          </div>

          <div className="mt-2 space-y-0.5">
            <Link href="/dashboard/profile" role="menuitem" onClick={close} className={itemClass}>
              <BadgeCheck className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Profile
            </Link>
<Link href="/dashboard/settings" role="menuitem" onClick={close} className={itemClass}>
              <Settings className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Settings
            </Link>
          </div>

          <div className="my-2 border-t border-app-line" />

          <div className="space-y-0.5">
            <Link href="/dashboard/help" role="menuitem" onClick={close} className={itemClass}>
              <CircleHelp className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Help center
            </Link>
            <form action="/logout" method="post">
              <button type="submit" role="menuitem" className={itemClass + ' w-full'}>
                <LogOut className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
