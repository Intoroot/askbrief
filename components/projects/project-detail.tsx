'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, CalendarDays, Check, Mail, MessageSquare, Phone, StickyNote, Trash2, User } from 'lucide-react'
import { deleteProject, updateProject, useDB, useHydrated, type Client, type Project } from '@/lib/store/db'
import { Topbar } from '@/components/app/topbar'
import { ConfirmModal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { ReviewsTab } from '@/components/reviews/reviews-tab'
import { DeadlineBadge, PROJECT_STATUSES } from './projects-board'

const TABS = ['Overview', 'Reviews', 'Client', 'Brief', 'Submission', 'Notes'] as const
type Tab = (typeof TABS)[number]

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const hydrated = useHydrated()
  const { projects, clients, briefs, submissions } = useDB()
  const p = projects.find((x) => x.id === id)
  const [tab, setTab] = useState<Tab>('Overview')
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!hydrated) return null
  if (!p)
    return (
      <div className="p-10 text-center">
        <p className="font-medium text-app-text">This project doesn&apos;t exist</p>
        <Link href="/dashboard/projects" className="d-btn mt-4">Back to Projects</Link>
      </div>
    )

  const client = clients.find((c) => c.id === p.clientId)
  const brief = briefs.find((b) => b.id === p.briefId)
  const submission = submissions.find((s) => s.id === p.submissionId)

  return (
    <div className="flex min-h-full flex-col">
      <Topbar crumb="Projects" />
      <div className="px-6 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link href="/dashboard/projects" aria-label="Back to projects" className="mt-1 rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-app-text">{p.name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-app-muted">
                {client?.name ?? 'No client'}
                <DeadlineBadge p={p} />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="status">Status</label>
            <select
              id="status"
              value={p.status}
              onChange={(e) => {
                updateProject(p.id, { status: e.target.value as Project['status'] })
                toast(`Moved to ${e.target.value}`)
              }}
              className="rounded-lg border border-app-line bg-app-raised px-3 py-1.5 text-sm text-app-text"
            >
              {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button type="button" onClick={() => setConfirmDelete(true)} className="d-btn text-red-500">
              <Trash2 className="h-4 w-4" aria-hidden /> Delete
            </button>
          </div>
        </div>

        <div role="tablist" className="mt-6 flex gap-6 overflow-x-auto border-b border-app-line [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`-mb-px shrink-0 border-b-2 pb-3 text-sm ${tab === t ? 'border-app-text font-medium text-app-text' : 'border-transparent text-app-muted hover:text-app-text'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-3xl px-6 py-6">
        {tab === 'Overview' && <OverviewTab key={p.id} p={p} />}
        {tab === 'Reviews' && <ReviewsTab key={p.id} project={p} />}
        {tab === 'Client' && <ClientTab client={client} />}
        {tab === 'Brief' &&
          (brief ? (
            <Card>
              <p className="font-medium text-app-text">{brief.title}</p>
              <p className="mt-1 text-sm text-app-muted">{brief.questions.length} questions</p>
              <Link href={`/dashboard/briefs/${brief.id}`} className="d-btn mt-4">Open brief</Link>
            </Card>
          ) : (
            <Muted>No brief linked. Projects created from a submission link their brief automatically.</Muted>
          ))}
        {tab === 'Submission' &&
          (submission ? (
            <Card>
              <p className="font-medium text-app-text">{submission.briefTitle}</p>
              <p className="mt-1 text-sm text-app-muted">
                Submitted {new Date(submission.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <Link href={`/dashboard/submissions/${submission.id}`} className="d-btn mt-4">Open submission</Link>
            </Card>
          ) : (
            <Muted>No submission linked.</Muted>
          ))}
        {tab === 'Notes' && <NotesTab key={p.id} p={p} />}
      </div>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteProject(p.id)
          toast('Project deleted')
          router.push('/dashboard/projects')
        }}
        title="Delete this project?"
        text="The client, brief and submission stay. This can't be undone."
        confirmLabel="Delete project"
        danger
      />
    </div>
  )
}

function OverviewTab({ p }: { p: Project }) {
  const [form, setForm] = useState({ name: p.name, description: p.description, startDate: p.startDate, deadline: p.deadline ?? '' })
  const dirty = form.name !== p.name || form.description !== p.description || form.startDate !== p.startDate || form.deadline !== (p.deadline ?? '')
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!form.name.trim()) return setError('The project needs a name.')
        if (form.deadline && form.deadline < form.startDate) return setError('The deadline can’t be before the start date.')
        setError(null)
        updateProject(p.id, { name: form.name.trim(), description: form.description, startDate: form.startDate, deadline: form.deadline || undefined })
        toast('Project saved')
      }}
      className="space-y-4"
    >
      <label className="block text-sm font-medium text-app-text">
        Project name
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
      </label>
      <label className="block text-sm font-medium text-app-text">
        Description
        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} className={fieldClass + ' resize-none'} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-app-text">
          Start date
          <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={fieldClass} />
        </label>
        <label className="block text-sm font-medium text-app-text">
          Deadline
          <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={fieldClass} />
        </label>
      </div>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <button type="submit" disabled={!dirty} className="d-btn-primary py-2">Save changes</button>
    </form>
  )
}

function ClientTab({ client }: { client?: Client }) {
  const { submissions, projects } = useDB()
  if (!client)
    return <EmptyTab icon={User} title="No client linked" text="This project has no client yet. Projects created from a submission link their client automatically." />

  const subCount = submissions.filter((s) => s.clientId === client.id).length
  const projCount = projects.filter((p) => p.clientId === client.id).length
  const meta = [client.company, `Client since ${fmtDate(client.createdAt)}`].filter(Boolean).join(' · ')

  const rows = (
    [
      { icon: Mail, label: 'Email', value: client.email, href: client.email ? `mailto:${client.email}` : undefined },
      { icon: Phone, label: 'Phone', value: client.phone },
      { icon: MessageSquare, label: 'Preferred contact', value: client.contactMethod },
      { icon: CalendarDays, label: 'Date of birth', value: client.dob ? fmtDob(client.dob) : undefined },
    ] as { icon: typeof Mail; label: string; value?: string; href?: string }[]
  ).filter((r) => r.value)

  return (
    <div className="rounded-xl border border-app-line bg-app-card p-5">
      <div className="flex items-center gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-strong text-lg font-semibold uppercase text-white">
          {client.name.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-medium text-app-text">{client.name}</p>
          <p className="truncate text-sm text-app-muted">{meta}</p>
        </div>
        <Link href={`/dashboard/clients/${client.id}`} className="d-btn shrink-0">Open client</Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-lg bg-app-hover px-2.5 py-1 text-xs text-app-muted">
          <span className="font-medium text-app-text">{projCount}</span> project{projCount === 1 ? '' : 's'}
        </span>
        <span className="rounded-lg bg-app-hover px-2.5 py-1 text-xs text-app-muted">
          <span className="font-medium text-app-text">{subCount}</span> submission{subCount === 1 ? '' : 's'}
        </span>
      </div>

      {rows.length > 0 && (
        <dl className="mt-4 grid gap-x-6 gap-y-3.5 border-t border-app-line pt-4 sm:grid-cols-2">
          {rows.map((r) => {
            const Icon = r.icon
            return (
              <div key={r.label} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-app-muted" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-xs text-app-muted">{r.label}</dt>
                  <dd className="truncate text-sm text-app-text">
                    {r.href ? (
                      <a href={r.href} className="hover:text-accent hover:underline">{r.value}</a>
                    ) : (
                      r.value
                    )}
                  </dd>
                </div>
              </div>
            )
          })}
        </dl>
      )}
    </div>
  )
}

function NotesTab({ p }: { p: Project }) {
  const [notes, setNotes] = useState(p.notes)
  const [saved, setSaved] = useState(true)
  useEffect(() => {
    if (notes === p.notes) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(false)
    const t = setTimeout(() => {
      updateProject(p.id, { notes })
      setSaved(true)
    }, 600)
    return () => clearTimeout(t)
  }, [notes, p.id, p.notes])
  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-medium text-app-text">
            <StickyNote className="h-4 w-4 text-app-muted" aria-hidden /> Working notes
          </h2>
          <p className="mt-0.5 text-sm text-app-muted">Private to your workspace — decisions, links, feedback rounds.</p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 text-xs ${saved ? 'text-app-muted' : 'text-accent'}`}>
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden /> Saved
            </>
          ) : (
            'Saving…'
          )}
        </span>
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={14}
        placeholder="Decisions, links, feedback rounds…"
        aria-label="Project notes"
        className={fieldClass + ' mt-0 resize-y leading-relaxed'}
      />
    </div>
  )
}

function EmptyTab({ icon: Icon, title, text }: { icon: typeof User; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-app-line bg-app-card text-app-muted">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 font-medium text-app-text">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-app-muted">{text}</p>
    </div>
  )
}

const fmtDob = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-xl border border-app-line bg-app-card p-5">{children}</div>
)
const Muted = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-app-muted">{children}</p>
