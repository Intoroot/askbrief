'use client'

import { useEffect, useRef, useState } from 'react'
import { LayoutDashboard, LogOut } from 'lucide-react'
import { appUrl } from '@/lib/urls'

export function UserMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold uppercase text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        {email.charAt(0)}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
          <p className="truncate px-3 py-2.5 text-xs text-gray-500">{email}</p>
          <a
            href={appUrl('/dashboard')}
            role="menuitem"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
          >
            <LayoutDashboard className="h-4 w-4 text-gray-500" aria-hidden />
            Dashboard
          </a>
          <form action={appUrl('/logout')} method="post">
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
            >
              <LogOut className="h-4 w-4 text-gray-500" aria-hidden />
              Logout
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
