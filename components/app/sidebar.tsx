'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Building2,
  ChevronRight,
  Contact,
  FilePlus2,
  FileText,
  FolderKanban,
  LayoutGrid,
  ListChecks,
  Inbox,
  Menu,
  PanelLeft,
  Tag,
  X,
  type LucideIcon,
} from 'lucide-react'
import { SidebarAccount } from './sidebar-account'
import { useDB } from '@/lib/store/db'

type NavItem = { href: string; label: string; icon: LucideIcon; pro?: boolean; badge?: 'unread' }

const sections: { label: string; items: NavItem[] }[] = [
  {
    label: 'Main',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutGrid },
      { href: '/dashboard/projects', label: 'Projects', icon: FolderKanban },
      { href: '/dashboard/tasks', label: 'Tasks', icon: ListChecks },
      { href: '/dashboard/briefs', label: 'My Briefs', icon: FileText },
      { href: '/dashboard/briefs/new', label: 'Create Brief', icon: FilePlus2 },
      { href: '/dashboard/submissions', label: 'Submissions', icon: Inbox, badge: 'unread' },
      { href: '/dashboard/clients', label: 'Clients', icon: Contact },
      { href: '/dashboard/tags', label: 'Tags', icon: Tag },
    ],
  },
  {
    label: 'Workspace',
    items: [{ href: '/dashboard/organization', label: 'Organization', icon: Building2 }],
  },
]

const STORAGE_KEY = 'intoroot:sidebar-collapsed'

function isActive(pathname: string, href: string) {
  if (href === '/dashboard' || href === '/dashboard/briefs') return pathname === href
  return pathname === href || pathname.startsWith(href + '/')
}

function NavLink({ item, pathname, onNavigate, collapsed }: { item: NavItem; pathname: string; onNavigate: () => void; collapsed: boolean }) {
  const active = isActive(pathname, item.href)
  const { submissions } = useDB()
  const unread = submissions.filter((s) => !s.read).length
  const Icon = item.icon

  if (collapsed) {
    return (
      <Link
        href={item.href}
        onClick={onNavigate}
        title={item.label}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        className={`relative mx-auto flex size-9 items-center justify-center rounded-lg transition ${
          active ? 'bg-accent-strong text-white' : 'text-app-muted hover:bg-app-hover hover:text-app-text'
        }`}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden />
        {item.badge === 'unread' && unread > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent" aria-hidden />}
      </Link>
    )
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
        active ? 'bg-accent-strong font-medium text-white' : 'text-app-muted hover:bg-app-hover hover:text-app-text'
      }`}
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden />
      <span className="flex-1">{item.label}</span>
      {item.badge === 'unread' && unread > 0 && (
        <span className={`rounded-full px-1.5 text-xs font-medium ${active ? 'bg-white/20 text-white' : 'bg-accent/15 text-accent'}`}>{unread}</span>
      )}
      {item.pro && !active && <span className="rounded border border-app-line px-1.5 py-px text-[10px] font-medium text-accent">Pro</span>}
      {active && <ChevronRight className="h-4 w-4 opacity-80" aria-hidden />}
    </Link>
  )
}

function SidebarContent({
  pathname,
  onNavigate,
  collapsed,
  onToggle,
}: {
  pathname: string
  onNavigate: () => void
  collapsed: boolean
  onToggle?: () => void
}) {
  return (
    <div className="flex h-full flex-col">
      <div className={`flex pb-5 pt-1 ${collapsed ? 'flex-col items-center gap-2' : 'items-center justify-between px-2'}`}>
        {!collapsed && <div className="text-lg font-semibold text-app-text">askbrief</div>}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className="flex size-8 items-center justify-center rounded-lg text-app-muted transition hover:bg-app-hover hover:text-app-text"
          >
            <PanelLeft className="h-[18px] w-[18px]" aria-hidden />
          </button>
        )}
      </div>

      <nav aria-label="App" className="mt-4 flex-1 space-y-6 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sections.map((s) => (
          <div key={s.label}>
            {!collapsed && <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-app-muted/70">{s.label}</p>}
            <div className="space-y-0.5">
              {s.items.map((item) => (
                <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} collapsed={collapsed} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-3 pt-4">
        <SidebarAccount collapsed={collapsed} />
      </div>
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const close = () => setOpen(false)

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading a browser-only preference
      setCollapsed(window.localStorage.getItem(STORAGE_KEY) === '1')
    } catch {
      /* keep expanded */
    }
  }, [])

  const toggleCollapsed = () =>
    setCollapsed((v) => {
      const next = !v
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-app-line bg-app-raised px-4 py-3 lg:hidden">
        <div className="font-semibold text-app-text">askbrief</div>
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-app-muted hover:bg-app-hover">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/60" onClick={close} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-app-line bg-app-raised p-4">
            <button type="button" onClick={close} aria-label="Close menu" className="absolute right-3 top-3 z-10 rounded-lg p-2 text-app-muted hover:bg-app-hover">
              <X className="h-5 w-5" />
            </button>
            {/* The mobile menu is always expanded. */}
            <SidebarContent pathname={pathname} onNavigate={close} collapsed={false} />
          </aside>
        </div>
      )}

      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-app-line bg-app-raised py-4 transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[76px] px-2' : 'w-64 px-4'
        }`}
      >
        <SidebarContent pathname={pathname} onNavigate={() => {}} collapsed={collapsed} onToggle={toggleCollapsed} />
      </aside>
    </>
  )
}
