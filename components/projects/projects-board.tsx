'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CalendarDays, ChevronDown, Circle, LayoutList, Plus, Search, SquareKanban, Star, User } from 'lucide-react'
import { toggleProjectPin, updateProject, useDB, useHydrated, type Project, type ProjectStatus } from '@/lib/store/db'
import { toast } from '@/components/ui/toast'
import { useNowMs } from '@/lib/use-now'
import { ProjectFormModal } from './project-form'

export const PROJECT_STATUSES: ProjectStatus[] = ['New', 'In Progress', 'On Hold', 'Completed']
const bar: Record<ProjectStatus, string> = {
  New: 'bg-col-new',
  'In Progress': 'bg-col-progress',
  'On Hold': 'bg-col-hold',
  Completed: 'bg-col-done',
}

/** Dot colour per status, matching each board column's hue. */
const statusDot: Record<ProjectStatus, string> = {
  New: 'bg-sky-500',
  'In Progress': 'bg-amber-500',
  'On Hold': 'bg-violet-500',
  Completed: 'bg-emerald-500',
}

/** Status pill with a colour dot, tinted like the board column. */
function StatusPill({ st }: { st: ProjectStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium text-app-text ${bar[st]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${statusDot[st]}`} aria-hidden />
      {st}
    </span>
  )
}

/** Small square cover thumbnail, or a tinted initial when there's no cover. */
function ProjectThumb({ p }: { p: Project }) {
  if (p.cover)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.cover} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" />
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-app-hover text-xs font-semibold uppercase text-app-muted">
      {p.name.charAt(0) || '?'}
    </span>
  )
}

/** Pinned projects sort before the rest, keeping their existing order otherwise. */
export const byPinned = (a: Project, b: Project) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)

/** Star toggle to pin/unpin a project. Stops the click from opening the card. */
export function PinButton({ p, className = '' }: { p: Project; className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleProjectPin(p.id)
      }}
      aria-pressed={!!p.pinned}
      aria-label={p.pinned ? `Unpin ${p.name}` : `Pin ${p.name}`}
      title={p.pinned ? 'Unpin' : 'Pin'}
      className={`shrink-0 rounded-md p-1 transition ${
        p.pinned ? 'text-accent' : 'text-app-muted hover:text-app-text'
      } ${className}`}
    >
      <Star className={`h-4 w-4 ${p.pinned ? 'fill-current' : ''}`} aria-hidden />
    </button>
  )
}

/** "Due in 3 days" / "Overdue" badge for project deadlines. */
export function DeadlineBadge({ p }: { p: Project }) {
  const now = useNowMs()
  if (!p.deadline || p.status === 'Completed' || !now) return null
  const days = Math.ceil((new Date(p.deadline + 'T23:59:59').getTime() - now) / 864e5)
  const label = days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`
  const tone = days < 0 ? 'bg-red-500/15 text-red-500' : days <= 3 ? 'bg-amber-500/15 text-amber-600' : 'bg-app-hover text-app-muted'
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ${tone}`}>
      <CalendarDays className="h-3 w-3" aria-hidden /> {label}
    </span>
  )
}

export function ProjectsBoard() {
  const hydrated = useHydrated()
  const { projects, clients } = useDB()
  const [view, setView] = useState<'board' | 'list'>('board')
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all')
  const [newOpen, setNewOpen] = useState(false)
  const [newStatus, setNewStatus] = useState<ProjectStatus>('New')
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<ProjectStatus | null>(null)
  const [collapsed, setCollapsed] = useState<Set<ProjectStatus>>(() => new Set())
  const toggleCol = (s: ProjectStatus) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(s)) next.delete(s)
      else next.add(s)
      return next
    })

  if (!hydrated) return null
  const clientName = (id?: string) => clients.find((c) => c.id === id)?.name
  const query = q.trim().toLowerCase()
  const list = projects.filter((p) => !query || p.name.toLowerCase().includes(query) || clientName(p.clientId)?.toLowerCase().includes(query))

  const openNew = (s: ProjectStatus) => {
    setNewStatus(s)
    setNewOpen(true)
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-app-line">
        <div role="tablist" className="-mb-px flex gap-6">
          {([
            ['board', 'Board', SquareKanban],
            ['list', 'List', LayoutList],
          ] as const).map(([v, label, Icon]) => (
            <button
              key={v}
              role="tab"
              type="button"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`flex items-center gap-2 border-b-2 pb-3 text-sm ${view === v ? 'border-app-text font-medium text-app-text' : 'border-transparent text-app-muted hover:text-app-text'}`}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 pb-3">
          <label className="flex w-56 items-center gap-2 rounded-lg border border-app-line bg-app-raised px-3 py-1.5 text-sm">
            <Search className="h-4 w-4 text-app-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects" aria-label="Search projects" className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted" />
          </label>
          <button type="button" onClick={() => openNew('New')} className="d-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> New Project
          </button>
        </div>
      </div>

      {view === 'board' ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PROJECT_STATUSES.map((st) => {
            const col = list.filter((p) => p.status === st).sort(byPinned)
            return (
              <section
                key={st}
                aria-label={st}
                onDragOver={(e) => {
                  e.preventDefault()
                  setOver(st)
                }}
                onDragLeave={() => setOver(null)}
                onDrop={() => {
                  if (dragId) {
                    const p = projects.find((x) => x.id === dragId)
                    if (p && p.status !== st) {
                      updateProject(dragId, { status: st })
                      toast(`Moved to ${st}`)
                    }
                  }
                  setDragId(null)
                  setOver(null)
                }}
                className={`rounded-xl transition ${over === st ? 'ring-2 ring-accent/50' : ''}`}
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={!collapsed.has(st)}
                  aria-label={`${collapsed.has(st) ? 'Expand' : 'Collapse'} ${st}`}
                  onClick={() => toggleCol(st)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleCol(st)
                    }
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-app-text ${bar[st]}`}
                >
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${collapsed.has(st) ? '-rotate-90' : ''}`} aria-hidden />
                  <Circle className="h-4 w-4" aria-hidden />
                  {st}
                  <span className="rounded bg-black/10 px-1.5 text-xs dark:bg-white/10">{col.length}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      openNew(st)
                    }}
                    aria-label={`Add project to ${st}`}
                    className="ml-auto rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {!collapsed.has(st) && (
                <div className="mt-3 max-h-[calc(100vh-15rem)] min-h-32 space-y-3 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {col.map((p) => (
                    <Link
                      key={p.id}
                      href={`/dashboard/projects/${p.id}`}
                      draggable
                      onDragStart={() => setDragId(p.id)}
                      onDragEnd={() => setDragId(null)}
                      className={`group block rounded-xl border bg-app-card p-4 transition hover:border-app-muted/50 ${p.pinned ? 'border-accent/40' : 'border-app-line'} ${dragId === p.id ? 'opacity-50' : ''}`}
                    >
                      {p.cover && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover} alt="" className="mb-3 h-24 w-full rounded-lg object-cover" />
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-app-text">{p.name}</p>
                        <PinButton p={p} className={p.pinned ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'} />
                      </div>
                      {p.description && <p className="mt-1.5 line-clamp-2 text-sm text-app-muted">{p.description}</p>}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {clientName(p.clientId) && (
                          <span className="d-tag gap-1"><User className="h-3 w-3" aria-hidden /> {clientName(p.clientId)}</span>
                        )}
                        <DeadlineBadge p={p} />
                      </div>
                      {p.tags && p.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {p.tags.map((t) => (
                            <span key={t} className="rounded-md bg-app-hover px-1.5 py-0.5 text-[11px] text-app-muted">{t}</span>
                          ))}
                        </div>
                      )}
                    </Link>
                  ))}
                  {col.length === 0 && (
                    <button
                      type="button"
                      onClick={() => openNew(st)}
                      className="flex h-32 w-full items-center justify-center rounded-xl border border-dashed border-app-line px-4 text-center text-sm text-app-muted transition hover:border-accent hover:text-accent"
                    >
                      {st === 'New' && projects.length === 0 ? 'Create Your First Project' : `Drop or add a project`}
                    </button>
                  )}
                </div>
                )}
              </section>
            )
          })}
        </div>
      ) : (
        <div className="mt-6">
          {list.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-app-line bg-app-card px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-app-hover text-app-muted">
                <LayoutList className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-3 font-medium text-app-text">{query ? 'No projects match' : 'No projects yet'}</p>
              <p className="mt-1 max-w-xs text-sm text-app-muted">
                {query ? 'Try a different search.' : 'Accepted briefs become projects, or add one yourself.'}
              </p>
              {!query && (
                <button type="button" onClick={() => openNew('New')} className="d-btn-primary mt-4">
                  <Plus className="h-4 w-4" aria-hidden /> New Project
                </button>
              )}
            </div>
          ) : (
            (() => {
              const rows = (statusFilter === 'all' ? list : list.filter((p) => p.status === statusFilter)).sort(byPinned)
              return (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(['all', ...PROJECT_STATUSES] as const).map((s) => {
                      const n = s === 'all' ? list.length : list.filter((p) => p.status === s).length
                      const on = statusFilter === s
                      return (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setStatusFilter(s)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition ${
                            on ? 'border-app-text/60 bg-app-hover text-app-text' : 'border-app-line text-app-muted hover:text-app-text'
                          }`}
                        >
                          {s !== 'all' && <span className={`h-1.5 w-1.5 rounded-full ${statusDot[s]}`} aria-hidden />}
                          {s === 'all' ? 'All' : s}
                          <span className={`rounded px-1.5 text-xs ${on ? 'bg-app-text/10 text-app-text' : 'bg-app-hover text-app-muted'}`}>{n}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-4 overflow-hidden rounded-xl border border-app-line bg-app-card">
                    <div className="hidden grid-cols-[28px_minmax(0,1.7fr)_minmax(0,1fr)_132px_140px_92px] gap-3 border-b border-app-line px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-app-muted sm:grid">
                      <span />
                      <span>Project</span>
                      <span>Client</span>
                      <span>Status</span>
                      <span>Deadline</span>
                      <span className="text-right">Updated</span>
                    </div>
                    {rows.length === 0 && (
                      <p className="px-5 py-10 text-center text-sm text-app-muted">No {statusFilter.toLowerCase()} projects.</p>
                    )}
                    {rows.map((p) => (
                      <Link
                        key={p.id}
                        href={`/dashboard/projects/${p.id}`}
                        className="group grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 border-b border-app-line px-4 py-3 last:border-0 hover:bg-app-hover/50 sm:grid-cols-[28px_minmax(0,1.7fr)_minmax(0,1fr)_132px_140px_92px]"
                      >
                        <PinButton p={p} className={p.pinned ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'} />
                        <span className="flex min-w-0 items-center gap-3">
                          <ProjectThumb p={p} />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-app-text">{p.name}</span>
                            <span className="block truncate text-xs text-app-muted sm:hidden">{clientName(p.clientId) ?? 'No client'}</span>
                          </span>
                        </span>
                        <span className="hidden min-w-0 truncate text-sm text-app-muted sm:block">{clientName(p.clientId) ?? 'No client'}</span>
                        <span className="hidden sm:block">
                          <StatusPill st={p.status} />
                        </span>
                        <span className="hidden sm:block">
                          <DeadlineBadge p={p} />
                        </span>
                        <span className="hidden text-right text-xs text-app-muted sm:block">
                          {new Date(p.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                        </span>
                        <span className="justify-self-end sm:hidden">
                          <StatusPill st={p.status} />
                        </span>
                      </Link>
                    ))}
                  </div>
                </>
              )
            })()
          )}
        </div>
      )}

      <ProjectFormModal open={newOpen} onClose={() => setNewOpen(false)} status={newStatus} />
    </div>
  )
}
