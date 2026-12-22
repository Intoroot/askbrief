'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Database, Inbox, MoreHorizontal, Search } from 'lucide-react'
import { loadSampleData, setSubmissionStatus, useDB, useHydrated, type SubmissionStatus } from '@/lib/store/db'
import { getTemplate } from '@/lib/briefs/templates'
import { toast } from '@/components/ui/toast'

const STATUSES: SubmissionStatus[] = ['New', 'In Review', 'Accepted', 'Rejected']
type Tab = 'All' | SubmissionStatus

export const statusClass: Record<SubmissionStatus, string> = {
  New: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  'In Review': 'bg-amber-500/15 text-amber-600',
  Accepted: 'bg-accent/15 text-accent',
  Rejected: 'bg-red-500/15 text-red-500',
}

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const COLLAPSED = 4 // "All" + 3 tags

/** Tag filter chips, collapsed to a few with a "…" button that reveals the rest. */
function TagFilter({ options, value, onChange }: { options: string[]; value: string; onChange: (tag: string) => void }) {
  const [showAll, setShowAll] = useState(false)
  const chips = ['all', ...options]

  let visible = showAll ? chips : chips.slice(0, COLLAPSED)
  if (!showAll && value !== 'all' && !visible.includes(value)) visible = [...visible, value]
  const hiddenCount = chips.length - COLLAPSED

  return (
    <div className="flex flex-wrap items-center gap-2">
      {visible.map((tag) => (
        <button
          key={tag}
          type="button"
          aria-pressed={value === tag}
          onClick={() => onChange(tag)}
          className={`rounded-lg border px-3 py-1.5 text-sm transition ${
            value === tag ? 'border-app-text/60 bg-app-hover text-app-text' : 'border-app-line text-app-muted hover:text-app-text'
          }`}
        >
          {tag === 'all' ? 'All' : tag}
        </button>
      ))}
      {chips.length > COLLAPSED &&
        (showAll ? (
          <button type="button" onClick={() => setShowAll(false)} className="rounded-lg border border-app-line px-3 py-1.5 text-sm text-app-muted transition hover:text-app-text">
            Show less
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            aria-label={`Show ${hiddenCount} more tags`}
            title={`Show ${hiddenCount} more`}
            className="flex items-center gap-1 rounded-lg border border-app-line px-3 py-1.5 text-sm text-app-muted transition hover:border-app-text/60 hover:text-app-text"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden /> {hiddenCount}
          </button>
        ))}
    </div>
  )
}

export function SubmissionsList() {
  const hydrated = useHydrated()
  const { submissions, clients, briefs } = useDB()
  const [tab, setTab] = useState<Tab>('All')
  const [q, setQ] = useState('')
  const [tagFilter, setTagFilter] = useState('all')
  const [selected, setSelected] = useState<string[]>([])

  if (!hydrated) return null

  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? 'Unknown client'
  const count = (t: Tab) => (t === 'All' ? submissions.length : submissions.filter((s) => s.status === t).length)
  // Tags come from each submission's brief template, so chips stay short even with long titles.
  const tagsOf = (briefId: string) => {
    const b = briefs.find((x) => x.id === briefId)
    if (!b) return []
    // The brief's own tags win (custom briefs set these); otherwise inherit the template's.
    return b.tags?.length ? b.tags : getTemplate(b.templateSlug)?.tags ?? []
  }
  const tagOptions = Array.from(new Set(submissions.flatMap((s) => tagsOf(s.briefId))))
  const query = q.trim().toLowerCase()
  const rows = submissions.filter(
    (s) =>
      (tab === 'All' || s.status === tab) &&
      (tagFilter === 'all' || tagsOf(s.briefId).includes(tagFilter)) &&
      (!query || clientName(s.clientId).toLowerCase().includes(query) || s.briefTitle.toLowerCase().includes(query)),
  )
  const hasPublished = briefs.some((b) => b.status === 'published')

  if (submissions.length === 0)
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-14 text-center">
        <Inbox className="h-6 w-6 text-app-muted" aria-hidden />
        <p className="mt-3 font-medium text-app-text">Share Your Brief Link</p>
        <p className="mt-1 max-w-sm text-sm text-app-muted">
          When a client completes one of your published briefs, their answers and files arrive here.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href={hasPublished ? '/dashboard/briefs' : '/dashboard/briefs/new'} className="d-btn-primary">
            {hasPublished ? 'Go to My Briefs' : 'Create a brief'}
          </Link>
          <button
            type="button"
            onClick={() => {
              loadSampleData()
              toast('Sample data added')
            }}
            className="d-btn"
          >
            <Database className="h-4 w-4" aria-hidden /> Add sample data
          </button>
        </div>
      </div>
    )

  return (
    <div>
      <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-app-line">
        {(['All', ...STATUSES] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t)
              setSelected([])
            }}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm ${
              tab === t ? 'border-app-text font-medium text-app-text' : 'border-transparent text-app-muted hover:text-app-text'
            }`}
          >
            {t}
            <span className="rounded bg-app-hover px-1.5 text-xs">{count(t)}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <TagFilter options={tagOptions} value={tagFilter} onChange={setTagFilter} />
        <label className="flex w-64 items-center gap-2 rounded-lg border border-app-line bg-app-raised px-3 py-1.5 text-sm">
          <Search className="h-4 w-4 text-app-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients or briefs" aria-label="Search submissions" className="w-full bg-transparent text-app-text outline-none placeholder:text-app-muted" />
        </label>
      </div>

      {selected.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-app-line bg-app-raised px-4 py-2 text-sm">
          <span className="text-app-text">{selected.length} selected</span>
          <div className="flex flex-wrap gap-2">
            {STATUSES.filter((st) => st !== 'New' && st !== tab).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setSubmissionStatus(selected, st)
                  toast(`Marked ${selected.length} as ${st}`)
                  setSelected([])
                }}
                className="d-btn"
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-xl border border-app-line bg-app-card">
        <div className="hidden grid-cols-[28px_minmax(0,1.4fr)_1fr_120px_110px_20px] gap-3 border-b border-app-line px-4 py-2.5 text-xs text-app-muted sm:grid">
          <input
            type="checkbox"
            aria-label="Select all"
            checked={rows.length > 0 && selected.length === rows.length}
            onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])}
            className="h-4 w-4 accent-[var(--color-accent-strong)]"
          />
          <span>Client</span>
          <span>Brief</span>
          <span>Submitted</span>
          <span>Status</span>
          <span />
        </div>
        {rows.length === 0 && <p className="px-5 py-10 text-center text-sm text-app-muted">No submissions match.</p>}
        {rows.map((s) => (
          <div key={s.id} className="grid grid-cols-[28px_minmax(0,1fr)_20px] items-center gap-3 border-b border-app-line px-4 py-3 last:border-0 hover:bg-app-hover/50 sm:grid-cols-[28px_minmax(0,1.4fr)_1fr_120px_110px_20px]">
            <input
              type="checkbox"
              checked={selected.includes(s.id)}
              onChange={() => setSelected((x) => (x.includes(s.id) ? x.filter((y) => y !== s.id) : [...x, s.id]))}
              aria-label={`Select submission from ${clientName(s.clientId)}`}
              className="h-4 w-4 accent-[var(--color-accent-strong)]"
            />
            <Link href={`/dashboard/submissions/${s.id}`} className="flex min-w-0 items-center gap-2">
              {!s.read && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />}
              <span className="min-w-0">
                <span className={`block truncate text-sm text-app-text ${s.read ? '' : 'font-semibold'}`}>{clientName(s.clientId)}</span>
                <span className="block truncate text-xs text-app-muted sm:hidden">{s.briefTitle}</span>
              </span>
              {s.sample && <span className="d-tag shrink-0 text-app-muted">Sample</span>}
            </Link>
            <span className="hidden truncate text-sm text-app-muted sm:block">{s.briefTitle}</span>
            <span className="hidden text-sm text-app-muted sm:block">{fmtDate(s.submittedAt)}</span>
            <span className="hidden sm:block">
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusClass[s.status]}`}>{s.status}</span>
            </span>
            <ChevronRight className="h-4 w-4 text-app-muted" aria-hidden />
          </div>
        ))}
      </div>
    </div>
  )
}
