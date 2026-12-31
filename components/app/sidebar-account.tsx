'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronsUpDown, LogOut, Settings, UserRound } from 'lucide-react'
import { useUser } from './user-context'
import { useDB } from '@/lib/store/db'

const APP_VERSION = 'v0.1.0'

const itemClass =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-app-text transition hover:bg-app-hover focus-visible:bg-app-hover focus-visible:outline-none'

function Avatar({ photo, initial, className = '' }: { photo?: string; initial: string; className?: string }) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-accent-strong font-semibold uppercase text-white ${className}`}>
      {initial}
    </span>
  )
}

/** Account menu pinned to the sidebar bottom: avatar + name that opens a popover upward. */
export function SidebarAccount({ collapsed = false }: { collapsed?: boolean }) {
  const { email: account, local } = useUser()
  const email = local ? 'On this computer' : account
  const { profile } = useDB()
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
  const name = profile.name || (local ? 'You' : account.split('@')[0]) || 'Your account'
  const initial = name.charAt(0).toUpperCase() || '?'

  return (
    <div ref={ref} className="relative">
      {open && (
        <div
          role="menu"
          className={`absolute bottom-full z-50 mb-2 rounded-2xl border border-app-line bg-app-raised p-2 shadow-xl shadow-black/20 ${
            collapsed ? 'left-0 w-64' : 'inset-x-0'
          }`}
        >
          <div className="flex items-center gap-3 rounded-xl border border-app-line bg-app-card p-3">
            <Avatar photo={profile.photo} initial={initial} className="h-10 w-10 text-base" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-app-text">{name}</p>
              <p className="truncate text-xs text-app-muted">{email || 'Free plan'}</p>
            </div>
          </div>

          <div className="mt-2 space-y-0.5">
            <Link href="/dashboard/profile" role="menuitem" onClick={close} className={itemClass}>
              <UserRound className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Profile
            </Link>
            <Link href="/dashboard/settings" role="menuitem" onClick={close} className={itemClass}>
              <Settings className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Settings
            </Link>
          </div>

          {!local && (
            <>
              <div className="my-2 border-t border-app-line" />

              <form action="/logout" method="post">
                <button type="submit" role="menuitem" className={itemClass + ' w-full'}>
                  <LogOut className="h-[18px] w-[18px] text-app-muted" aria-hidden /> Log out
                </button>
              </form>
            </>
          )}

          <p className="px-3 pb-1 pt-2 text-[11px] text-app-muted">{APP_VERSION} · Terms &amp; Conditions</p>
        </div>
      )}

      {collapsed ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Account menu"
          title={name}
          className="mx-auto flex items-center justify-center rounded-full transition hover:opacity-90"
        >
          <Avatar photo={profile.photo} initial={initial} className="h-9 w-9 text-sm" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex w-full items-center gap-2.5 rounded-xl border border-app-line bg-app-card px-2.5 py-2 text-left transition hover:bg-app-hover"
        >
          <Avatar photo={profile.photo} initial={initial} className="h-8 w-8 text-sm" />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-medium text-app-text">{name}</span>
            <span className="block truncate text-xs text-app-muted">{email}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-app-muted" aria-hidden />
        </button>
      )}
    </div>
  )
}
