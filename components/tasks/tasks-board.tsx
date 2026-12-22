'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  LayoutList,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SquareKanban,
  Trash2,
} from 'lucide-react'
import {
  TASK_STATUSES,
  deleteTask,
  isTaskOverdue,
  updateTask,
  useDB,
  useHydrated,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '@/lib/store/db'
import { useNowMs } from '@/lib/use-now'
import { toast } from '@/components/ui/toast'
import { TaskFormModal } from './task-form'

/** Soft pill styling per status, matching the design. */
const statusPill: Record<TaskStatus, string> = {
  'To Do': 'bg-app-hover text-app-muted',
  'In Progress': 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  Review: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  Completed: 'bg-accent/15 text-accent',
}

/** Board column header tint per status. */
const colBar: Record<TaskStatus, string> = {
  'To Do': 'bg-col-new',
  'In Progress': 'bg-col-progress',
  Review: 'bg-col-hold',
  Completed: 'bg-col-done',
}

const statusDot: Record<TaskStatus, string> = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-sky-500',
  Review: 'bg-amber-500',
  Completed: 'bg-emerald-500',
}

const priorityText: Record<TaskPriority, string> = {
  Low: 'text-emerald-600 dark:text-emerald-400',
  Medium: 'text-amber-600 dark:text-amber-500',
  High: 'text-red-500',
}

const fmtDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

function Avatar({ name }: { name?: string }) {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-strong text-xs font-semibold uppercase text-white">
      {(name ?? '?').charAt(0)}
    </span>
  )
}

function StatusPill({ st }: { st: TaskStatus }) {
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${statusPill[st]}`}>{st}</span>
}

function DraftBadge() {
  return <span className="inline-flex items-center rounded-md border border-dashed border-app-line px-2 py-0.5 text-xs font-medium text-app-muted">Draft</span>
}

/** ⋮ menu: edit a task, move it to another status, or delete it.
 *  Rendered with fixed positioning so it is never clipped by the list
 *  card's overflow, and flipped upward when it would run past the viewport. */
function TaskMenu({ task, onEdit }: { task: Task; onEdit: (t: Task) => void }) {
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ right: number; top?: number; bottom?: number }>({ right: 0 })

  const place = () => {
    const r = btnRef.current?.getBoundingClientRect()
    if (!r) return
    const h = menuRef.current?.offsetHeight ?? 260
    const spaceBelow = window.innerHeight - r.bottom
    const openUp = spaceBelow < h + 16 && r.top > spaceBelow
    setPos({
      right: Math.max(8, window.innerWidth - r.right),
      top: openUp ? undefined : Math.round(r.bottom + 6),
      bottom: openUp ? Math.round(window.innerHeight - r.top + 6) : undefined,
    })
  }

  // Measure the menu once it is in the DOM, then keep it anchored on scroll/resize.
  useLayoutEffect(() => {
    if (open) place()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    if (!open) return
    const onScroll = () => setOpen(false)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onScroll)
    }
  }, [open])

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        aria-label={`Actions for ${task.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="rounded-md p-1 text-app-muted transition hover:bg-app-hover hover:text-app-text"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            ref={menuRef}
            role="menu"
            style={{ right: pos.right, top: pos.top, bottom: pos.bottom }}
            className="fixed z-50 w-44 rounded-xl border border-app-line bg-app-raised p-1 shadow-xl shadow-black/20"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onEdit(task)
                setOpen(false)
              }}
              className="mb-0.5 flex w-full items-center gap-2 rounded-lg border-b border-app-line px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit task
            </button>
            {task.draft && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  updateTask(task.id, { draft: false })
                  setOpen(false)
                  toast('Draft published')
                }}
                className="mb-0.5 flex w-full items-center gap-2 rounded-lg border-b border-app-line px-2.5 py-2 text-left text-sm text-accent transition hover:bg-app-hover"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Publish draft
              </button>
            )}
            {TASK_STATUSES.filter((s) => s !== task.status).map((s) => (
              <button
                key={s}
                type="button"
                role="menuitem"
                onClick={() => {
                  updateTask(task.id, { status: s, draft: false })
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-app-text transition hover:bg-app-hover"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusDot[s]}`} aria-hidden /> Move to {s}
              </button>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                deleteTask(task.id)
                setOpen(false)
                toast('Task deleted')
              }}
              className="mt-0.5 flex w-full items-center gap-2 rounded-lg border-t border-app-line px-2.5 py-2 text-left text-sm text-red-500 transition hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete task
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export function TasksBoard() {
  const hydrated = useHydrated()
  const { tasks, clients, projects } = useDB()
  const now = useNowMs()
  const [view, setView] = useState<'board' | 'list'>('list')
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus | 'draft'>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [addStatus, setAddStatus] = useState<TaskStatus>('To Do')
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [over, setOver] = useState<TaskStatus | null>(null)
  const [collapsed, setCollapsed] = useState<Set<TaskStatus>>(() => new Set())
  const toggleCol = (s: TaskStatus) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(s)) next.delete(s)
      else next.add(s)
      return next
    })

  if (!hydrated) return null

  const projectName = (id?: string) => projects.find((p) => p.id === id)?.name
  const clientName = (id?: string) => clients.find((c) => c.id === id)?.name
  const query = q.trim().toLowerCase()
  const matchesQuery = (t: Task) =>
    !query || t.name.toLowerCase().includes(query) || (t.assignee ?? '').toLowerCase().includes(query) || (projectName(t.projectId) ?? '').toLowerCase().includes(query)
  // Drafts are held aside: out of the board, stats and the default list.
  const real = tasks.filter((t) => !t.draft)
  const list = real.filter(matchesQuery)
  const draftList = tasks.filter((t) => t.draft && matchesQuery(t))

  const openAdd = (s: TaskStatus) => {
    setAddStatus(s)
    setAddOpen(true)
  }

  const stats = [
    { label: 'Total Tasks', icon: ClipboardList, tone: 'text-accent bg-accent/10', value: real.length, caption: 'All tasks' },
    { label: 'In Progress', icon: Clock, tone: 'text-sky-500 bg-sky-500/10', value: real.filter((t) => t.status === 'In Progress').length, caption: 'Currently being worked on' },
    { label: 'Completed', icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-500/10', value: real.filter((t) => t.status === 'Completed').length, caption: 'Finished' },
    { label: 'Overdue', icon: AlertCircle, tone: 'text-red-500 bg-red-500/10', value: real.filter((t) => isTaskOverdue(t, now ?? Date.now())).length, caption: 'Missed deadlines' },
  ]

  const empty = tasks.length === 0

  return (
    <div>
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, icon: Icon, tone, value, caption }) => (
          <div key={label} className="rounded-xl border border-app-line bg-app-card p-4">
            <div className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <p className="text-sm font-medium text-app-text">{label}</p>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-app-text">{value}</p>
            <p className="mt-1 text-xs text-app-muted">{caption}</p>
          </div>
        ))}
      </div>

      {/* Toolbar: view tabs + search + add */}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-b border-app-line">
        <div role="tablist" className="-mb-px flex gap-6">
          {([
            ['list', 'List', LayoutList],
            ['board', 'Board', SquareKanban],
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
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted" />
          </label>
          <button type="button" onClick={() => openAdd('To Do')} className="d-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add Task
          </button>
        </div>
      </div>

      {empty ? (
        <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-app-line bg-app-card text-accent">
            <ClipboardList className="h-5 w-5" aria-hidden />
          </span>
          <p className="mt-4 font-medium text-app-text">No tasks yet</p>
          <p className="mt-1 max-w-sm text-sm text-app-muted">Create a task and assign it to a team member to get started.</p>
          <button type="button" onClick={() => openAdd('To Do')} className="d-btn-primary mt-5">
            <Plus className="h-4 w-4" aria-hidden /> Add Task
          </button>
        </div>
      ) : view === 'board' ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((st) => {
            const col = list.filter((t) => t.status === st)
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
                    const t = tasks.find((x) => x.id === dragId)
                    if (t && t.status !== st) {
                      updateTask(dragId, { status: st })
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
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium text-app-text ${colBar[st]}`}
                >
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${collapsed.has(st) ? '-rotate-90' : ''}`} aria-hidden />
                  <span className={`h-2 w-2 rounded-full ${statusDot[st]}`} aria-hidden />
                  {st}
                  <span className="rounded bg-black/10 px-1.5 text-xs dark:bg-white/10">{col.length}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      openAdd(st)
                    }}
                    aria-label={`Add task to ${st}`}
                    className="ml-auto rounded p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {!collapsed.has(st) && (
                <div className="mt-3 max-h-[calc(100vh-24rem)] min-h-32 space-y-3 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {col.map((t) => (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={() => setDragId(t.id)}
                      onDragEnd={() => setDragId(null)}
                      className={`group rounded-xl border border-app-line bg-app-card p-3.5 transition hover:border-app-muted/50 ${dragId === t.id ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-app-text">{t.name}</p>
                        <TaskMenu task={t} onEdit={setEditTask} />
                      </div>
                      {projectName(t.projectId) && <p className="mt-1 truncate text-xs text-app-muted">{projectName(t.projectId)}</p>}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-medium ${priorityText[t.priority]}`}>{t.priority}</span>
                        {t.dueDate && (
                          <span className={`text-xs ${isTaskOverdue(t, now ?? Date.now()) ? 'text-red-500' : 'text-app-muted'}`}>· {fmtDate(t.dueDate)}</span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center gap-2 border-t border-app-line pt-2.5">
                        <Avatar name={t.assignee} />
                        <span className="truncate text-xs text-app-text">{t.assignee ?? 'Unassigned'}</span>
                      </div>
                    </div>
                  ))}
                  {col.length === 0 && (
                    <button
                      type="button"
                      onClick={() => openAdd(st)}
                      className="flex h-28 w-full items-center justify-center rounded-xl border border-dashed border-app-line px-4 text-center text-sm text-app-muted transition hover:border-accent hover:text-accent"
                    >
                      Add a task
                    </button>
                  )}
                </div>
                )}
              </section>
            )
          })}
        </div>
      ) : (
        (() => {
          const rows = statusFilter === 'all' ? list : statusFilter === 'draft' ? draftList : list.filter((t) => t.status === statusFilter)
          const chips: Array<'all' | TaskStatus | 'draft'> = ['all', ...TASK_STATUSES, 'draft']
          return (
            <div className="mt-6">
              <div className="flex flex-wrap gap-2">
                {chips.map((s) => {
                  if (s === 'draft' && draftList.length === 0 && statusFilter !== 'draft') return null
                  const n = s === 'all' ? list.length : s === 'draft' ? draftList.length : list.filter((t) => t.status === s).length
                  const on = statusFilter === s
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setStatusFilter(s)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition ${
                        on ? 'border-app-text/60 bg-app-hover text-app-text' : 'border-app-line text-app-muted hover:text-app-text'
                      } ${s === 'draft' ? 'ml-auto' : ''}`}
                    >
                      {s !== 'all' && s !== 'draft' && <span className={`h-1.5 w-1.5 rounded-full ${statusDot[s]}`} aria-hidden />}
                      {s === 'all' ? 'All' : s === 'draft' ? 'Drafts' : s}
                      <span className={`rounded px-1.5 text-xs ${on ? 'bg-app-text/10 text-app-text' : 'bg-app-hover text-app-muted'}`}>{n}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-app-line bg-app-card">
                <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_84px_118px_120px_28px] gap-3 border-b border-app-line px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-app-muted lg:grid">
                  <span>Task Name</span>
                  <span>Project</span>
                  <span>Assignee</span>
                  <span>Priority</span>
                  <span>Status</span>
                  <span>Due Date</span>
                  <span />
                </div>
                {rows.length === 0 && <p className="px-5 py-10 text-center text-sm text-app-muted">No {statusFilter.toLowerCase()} tasks.</p>}
                {rows.map((t) => (
                  <div
                    key={t.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-app-line px-4 py-3 last:border-0 hover:bg-app-hover/50 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_84px_118px_120px_28px]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-app-text">{t.name}</span>
                      <span className="block truncate text-xs text-app-muted lg:hidden">
                        {projectName(t.projectId) ?? clientName(t.clientId) ?? t.assignee ?? '—'}
                      </span>
                    </span>
                    <span className="hidden min-w-0 truncate text-sm text-app-muted lg:block">{projectName(t.projectId) ?? '—'}</span>
                    <span className="hidden min-w-0 items-center gap-2 lg:flex">
                      <Avatar name={t.assignee} />
                      <span className="truncate text-sm text-app-text">{t.assignee ?? 'Unassigned'}</span>
                    </span>
                    <span className={`hidden text-sm font-medium lg:block ${priorityText[t.priority]}`}>{t.priority}</span>
                    <span className="hidden lg:block">
                      {t.draft ? <DraftBadge /> : <StatusPill st={t.status} />}
                    </span>
                    <span className={`hidden text-sm lg:block ${t.dueDate && isTaskOverdue(t, now ?? Date.now()) ? 'text-red-500' : 'text-app-muted'}`}>
                      {t.dueDate ? fmtDate(t.dueDate) : '—'}
                    </span>
                    <span className="flex items-center justify-end gap-1.5">
                      <span className="lg:hidden">
                        {t.draft ? <DraftBadge /> : <StatusPill st={t.status} />}
                      </span>
                      <TaskMenu task={t} onEdit={setEditTask} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        })()
      )}

      <TaskFormModal open={addOpen} onClose={() => setAddOpen(false)} status={addStatus} />
      <TaskFormModal open={!!editTask} onClose={() => setEditTask(null)} task={editTask ?? undefined} />
    </div>
  )
}
