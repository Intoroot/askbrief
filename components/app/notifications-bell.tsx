'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, CheckCheck, FolderKanban, Inbox, Settings, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { markNotificationsRead, useDB, useHydrated, type NotificationKind } from '@/lib/store/db'

const KIND_ICON: Record<NotificationKind, LucideIcon> = {
  Submissions: Inbox,
  Projects: FolderKanban,
  Team: Users,
  'Account & Security': ShieldCheck,
}

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`
  const d = Math.round(h / 24)
  return `${d} ${d === 1 ? 'day' : 'days'} ago`
}

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', hour: 'numeric', minute: '2-digit' })

export function NotificationsBell() {
  const router = useRouter()
  const hydrated = useHydrated()
  const { notifications } = useDB()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const ref = useRef<HTMLDivElement>(null)
  const unread = hydrated ? notifications.filter((n) => !n.read).length : 0
  const list = notifications.filter((n) => filter === 'all' || !n.read)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const tabs = [
    { value: 'all' as const, label: 'View all', count: notifications.length },
    { value: 'unread' as const, label: 'Unread', count: unread },
  ]

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative rounded-lg p-2 text-app-muted hover:bg-app-hover hover:text-app-text"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" className="absolute right-0 top-11 z-50 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-app-line bg-app-raised shadow-xl shadow-black/20">
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <p className="text-base font-semibold text-app-text">Notifications</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={unread === 0}
                onClick={() => markNotificationsRead()}
                aria-label="Mark all as read"
                title="Mark all as read"
                className="rounded-lg p-1.5 text-app-muted transition hover:bg-app-hover hover:text-app-text disabled:opacity-40"
              >
                <CheckCheck className="h-4 w-4" aria-hidden />
              </button>
              <Link
                href="/dashboard/settings"
                onClick={() => setOpen(false)}
                aria-label="Notification settings"
                title="Settings"
                className="rounded-lg p-1.5 text-app-muted transition hover:bg-app-hover hover:text-app-text"
              >
                <Settings className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>

          <div className="flex gap-1 px-3 pb-2">
            {tabs.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={filter === t.value}
                onClick={() => setFilter(t.value)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition ${
                  filter === t.value ? 'bg-app-hover font-medium text-app-text' : 'text-app-muted hover:text-app-text'
                }`}
              >
                {t.label}
                <span className={`rounded px-1.5 text-xs ${filter === t.value ? 'bg-app-card text-app-text' : 'bg-app-hover text-app-muted'}`}>{t.count}</span>
              </button>
            ))}
          </div>

          <ul className="max-h-96 divide-y divide-app-line overflow-y-auto border-t border-app-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {list.length === 0 && (
              <li className="px-4 py-10 text-center text-sm text-app-muted">{filter === 'unread' ? 'You’re all caught up.' : 'No notifications yet.'}</li>
            )}
            {list.map((n) => {
              const Icon = KIND_ICON[n.kind] ?? Bell
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationsRead([n.id])
                      setOpen(false)
                      router.push(n.href)
                    }}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-app-hover/60"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                      <Icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${n.read ? 'text-app-muted' : 'text-app-text'}`}>{n.text}</span>
                      <span className="mt-0.5 block text-xs text-app-muted">{when(n.createdAt)}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs text-app-muted">{ago(n.createdAt)}</span>
                      {!n.read && <span className="h-2 w-2 rounded-full bg-accent" aria-label="Unread" />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
