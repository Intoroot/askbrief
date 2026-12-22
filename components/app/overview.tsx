'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  Check,
  CircleDashed,
  FileText,
  FolderKanban,
  History,
  Inbox,
  PencilLine,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { TEMPLATES } from '@/lib/briefs/templates'
import { setChecklistHidden, useChecklistHidden, useLocalWorkspace } from '@/lib/local-workspace'
import { isActiveBrief, isActiveProject, useDB, useHydrated } from '@/lib/store/db'
import { statusClass } from '@/components/submissions/submissions-list'
import { useNowMs } from '@/lib/use-now'
import { DeadlineBadge, PinButton } from '@/components/projects/projects-board'
import { useUser } from './user-context'

const PERIODS = ['Last 7 days', 'Last 30 days', 'All time'] as const
type Period = (typeof PERIODS)[number]

const noop = () => () => {}

/** Client-only clock values (null on the server, so nothing time-based is prerendered). */
function useNow() {
  const hour = useSyncExternalStore(noop, () => new Date().getHours(), () => null)
  const date = useSyncExternalStore(
    noop,
    () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
    () => null,
  )
  return { hour, date }
}

const greeting = (h: number | null) =>
  h === null ? 'Welcome back' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'

const timeAgo = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

export function OverviewBody() {
  const { email } = useUser()
  const ws = useLocalWorkspace()
  const db = useDB()
  const hydrated = useHydrated()
  const hidden = useChecklistHidden()
  const now = useNowMs()
  const { hour, date } = useNow()
  const [period, setPeriod] = useState<Period>('Last 30 days')

  const name = email.split('@')[0]
  const checklist = [
    { label: 'Create Workspace', done: !!ws, href: '/onboarding' },
    { label: 'Complete Profile', done: !!(db.profile.name && db.profile.title), href: '/dashboard/profile' },
    { label: 'Create First Brief', done: db.briefs.length > 0, href: '/dashboard/briefs/new' },
    { label: 'Publish & Share Brief', done: db.briefs.some((b) => b.publishedAt), href: '/dashboard/briefs' },
  ]
  const doneCount = checklist.filter((c) => c.done).length

  // Period filter: applies to submission-based numbers and lists.
  const since = period === 'All time' ? 0 : now - (period === 'Last 7 days' ? 7 : 30) * 864e5
  const inPeriod = db.submissions.filter((s) => new Date(s.submittedAt).getTime() >= since)
  const stats = {
    'Active Projects': db.projects.filter(isActiveProject).length,
    'Active Briefs': db.briefs.filter(isActiveBrief).length,
    'New Submissions': inPeriod.filter((s) => s.status === 'New').length,
    'Pending Review': inPeriod.filter((s) => s.status === 'New' || s.status === 'In Review').length,
  }
  const clientName = (id?: string) => db.clients.find((c) => c.id === id)?.name
  const pinned = db.projects.filter((p) => p.pinned)

  const activity = [
    ...db.activity.slice(0, 6).map((a) => ({ icon: PencilLine, text: a.text, when: timeAgo(a.createdAt), href: a.href })),
    ...(ws ? [{ icon: Building2, text: `Created the ${ws.name} workspace`, when: timeAgo(ws.createdAt), href: undefined }] : []),
  ]

  return (
    <div className="space-y-6">
      {!ws && (
        <Link
          href="/onboarding"
          className="group flex items-center gap-4 rounded-xl border border-accent/40 bg-accent/10 px-5 py-4 transition hover:bg-accent/15"
        >
          <Sparkles className="h-5 w-5 shrink-0 text-accent" aria-hidden />
          <span className="flex-1">
            <span className="block text-sm font-medium text-app-text">Finish setting up your workspace</span>
            <span className="block text-sm text-app-muted">Name it, choose your service, and pick your first template. About a minute.</span>
          </span>
          <ArrowRight className="h-4 w-4 text-accent transition group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}

      {/* Welcome + period */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-app-text">
            {greeting(hour)}, {name}
          </h2>
          <p className="mt-0.5 text-sm text-app-muted">
            {ws ? ws.name : 'No workspace yet'}
            {date && <span>, {date}</span>}
          </p>
        </div>
        <div role="radiogroup" aria-label="Period" className="flex rounded-lg border border-app-line bg-app-raised p-0.5">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={`rounded-md px-3 py-1.5 text-xs transition ${
                period === p ? 'bg-app-card font-medium text-app-text ring-1 ring-app-line' : 'text-app-muted hover:text-app-text'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Stats: "—" until real data exists. Never invented numbers. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Active Projects', icon: FolderKanban },
          { label: 'Active Briefs', icon: FileText },
          { label: 'New Submissions', icon: Inbox },
          { label: 'Pending Review', icon: CircleDashed },
        ].map(({ label, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-app-line bg-app-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-app-muted">{label}</p>
              <Icon className="h-4 w-4 text-app-muted" aria-hidden />
            </div>
            <p className={`mt-3 text-3xl font-semibold tracking-tight ${hydrated && stats[label as keyof typeof stats] ? 'text-app-text' : 'text-app-muted/40'}`}>
              {hydrated ? stats[label as keyof typeof stats] : '—'}
            </p>
            <p className="mt-1 text-xs text-app-muted">{label === 'Active Projects' || label === 'Active Briefs' ? 'Right now' : period}</p>
          </div>
        ))}
      </div>
      <p className="-mt-3 text-xs text-app-muted">
        The period filter applies to New Submissions, Pending Review and Recent Submissions.
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {hydrated && db.projects.length > 0 && (
            <Panel title="Pinned Projects" href="/dashboard/projects">
              {pinned.length === 0 ? (
                <p className="px-5 py-5 text-sm text-app-muted">
                  Pin a project with the <Star className="inline h-3.5 w-3.5 -translate-y-px" aria-hidden /> star to keep it here for quick access.
                </p>
              ) : (
                pinned.map((p) => (
                  <Link key={p.id} href={`/dashboard/projects/${p.id}`} className="group flex items-center gap-3 border-b border-app-line px-5 py-3 last:border-0 hover:bg-app-hover/50">
                    <PinButton p={p} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-app-text">{p.name}</span>
                      <span className="block text-xs text-app-muted">{clientName(p.clientId) ?? 'No client'}</span>
                    </span>
                    <DeadlineBadge p={p} />
                    <span className="d-tag">{p.status}</span>
                  </Link>
                ))
              )}
            </Panel>
          )}
          <Panel title="Recent Projects" href="/dashboard/projects">
            {db.projects.length === 0 ? (
              <Empty icon={FolderKanban} text="Projects you create, or create from accepted submissions, appear here." cta={{ href: '/dashboard/projects', label: 'Create Your First Project' }} />
            ) : (
              db.projects.slice(0, 5).map((p) => (
                <Link key={p.id} href={`/dashboard/projects/${p.id}`} className="group flex items-center gap-3 border-b border-app-line px-5 py-3 last:border-0 hover:bg-app-hover/50">
                  <PinButton p={p} className={p.pinned ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-app-text">{p.name}</span>
                    <span className="block text-xs text-app-muted">{clientName(p.clientId) ?? 'No client'}</span>
                  </span>
                  <DeadlineBadge p={p} />
                  <span className="d-tag">{p.status}</span>
                </Link>
              ))
            )}
          </Panel>
          <Panel title="Recent Submissions" href="/dashboard/submissions">
            {inPeriod.length === 0 ? (
              <Empty
                icon={Inbox}
                text={db.submissions.length ? `No submissions in the ${period.toLowerCase()}.` : "Publish a brief and share its link. Your client's answers arrive here."}
                cta={{ href: db.briefs.length ? '/dashboard/briefs' : '/dashboard/briefs/new', label: db.briefs.length ? 'Share Your Brief Link' : 'Create your first brief' }}
              />
            ) : (
              inPeriod.slice(0, 5).map((s) => (
                <Link key={s.id} href={`/dashboard/submissions/${s.id}`} className="flex items-center gap-3 border-b border-app-line px-5 py-3 last:border-0 hover:bg-app-hover/50">
                  {!s.read && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-app-text">{clientName(s.clientId)}</span>
                    <span className="block truncate text-xs text-app-muted">{s.briefTitle}</span>
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusClass[s.status]}`}>{s.status}</span>
                </Link>
              ))
            )}
          </Panel>
          <Panel title="Start from a template">
            <div className="grid gap-3 p-4 sm:grid-cols-3">
              {TEMPLATES.map((t) => (
                <Link
                  key={t.slug}
                  href={`/dashboard/briefs/new/${t.slug}`}
                  className="group rounded-lg border border-app-line p-3 transition hover:border-accent"
                >
                  <FileText className="h-4 w-4 text-accent" aria-hidden />
                  <p className="mt-2 text-sm font-medium text-app-text">{t.name}</p>
                  <p className="mt-0.5 text-xs text-app-muted">{t.content.questions.length} questions</p>
                </Link>
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          {!hidden ? (
            <section className="rounded-xl border border-app-line bg-app-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-medium text-app-text">Getting Started</h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-app-muted">
                    {doneCount}/{checklist.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChecklistHidden(true)}
                    aria-label="Hide checklist"
                    title="Hide checklist"
                    className="rounded p-1 text-app-muted hover:bg-app-hover hover:text-app-text"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-3 h-1.5 rounded-full bg-app-hover">
                <div className="h-1.5 rounded-full bg-accent-strong transition-all" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
              </div>
              <ul className="mt-4 space-y-1">
                {checklist.map((c) => (
                  <li key={c.label}>
                    <Link href={c.href} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition hover:bg-app-hover">
                      {c.done ? (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent-strong text-white">
                          <Check className="h-3 w-3" aria-hidden />
                        </span>
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-app-muted/60" aria-hidden />
                      )}
                      <span className={c.done ? 'text-app-muted line-through' : 'text-app-text'}>{c.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <button type="button" onClick={() => setChecklistHidden(false)} className="text-sm text-app-muted hover:text-app-text">
              Show getting started
            </button>
          )}

          <section className="rounded-xl border border-app-line bg-app-card p-5">
            <h2 className="flex items-center gap-2 font-medium text-app-text">
              <History className="h-4 w-4 text-app-muted" aria-hidden /> Recent activity
            </h2>
            {activity.length === 0 ? (
              <p className="mt-3 text-sm text-app-muted">Your actions, like creating a brief or accepting a submission, show up here.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {activity.map((a, i) => {
                  const Icon = a.icon
                  const body = (
                    <>
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                      <span className="flex-1 text-sm text-app-text">{a.text}</span>
                      <span className="shrink-0 text-xs text-app-muted">{a.when}</span>
                    </>
                  )
                  return (
                    <li key={i}>
                      {a.href ? (
                        <Link href={a.href} className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-1 hover:bg-app-hover">{body}</Link>
                      ) : (
                        <div className="flex items-start gap-3">{body}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function Panel({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-app-line bg-app-card">
      <div className="flex items-center justify-between border-b border-app-line px-5 py-3">
        <h2 className="font-medium text-app-text">{title}</h2>
        {href && (
          <Link href={href} className="text-xs text-app-muted hover:text-app-text">
            View all
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

function Empty({
  icon: Icon,
  text,
  cta,
}: {
  icon: typeof Inbox
  text: string
  cta: { href: string; label: string }
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <Icon className="h-6 w-6 text-app-muted" aria-hidden />
      <p className="mt-3 max-w-sm text-sm text-app-muted">{text}</p>
      <Link href={cta.href} className="d-btn mt-4">
        {cta.label}
      </Link>
    </div>
  )
}
