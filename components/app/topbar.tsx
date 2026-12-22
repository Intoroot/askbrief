'use client'

import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { NotificationsBell } from './notifications-bell'

export function Topbar({ crumb }: { crumb: string }) {
  const router = useRouter()
  return (
    <div className="flex h-14 items-center justify-between border-b border-app-line px-6">
      <div className="flex items-center gap-1 text-sm">
        <button type="button" onClick={() => router.back()} aria-label="Back" className="rounded p-1 text-app-muted hover:bg-app-hover hover:text-app-text">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => router.forward()} aria-label="Forward" className="rounded p-1 text-app-muted hover:bg-app-hover hover:text-app-text">
          <ChevronRight className="h-4 w-4" />
        </button>
        <span className="ml-3 text-app-text">askbrief</span>
        <span className="text-app-muted">/</span>
        <span className="text-app-muted">{crumb}</span>
      </div>
      <div className="flex items-center gap-2">
        <NotificationsBell />
      </div>
    </div>
  )
}
