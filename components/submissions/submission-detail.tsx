'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Check, Copy, Download, FolderOpen, FolderPlus, Paperclip } from 'lucide-react'
import { markSubmissionRead, setSubmissionStatus, useDB, useHydrated, type AnswerValue, type StoredFile } from '@/lib/store/db'
import type { Question } from '@/lib/briefs/types'
import { Topbar } from '@/components/app/topbar'
import { ProjectFormModal } from '@/components/projects/project-form'
import { toast } from '@/components/ui/toast'
import { statusClass } from './submissions-list'

const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)
const fmtFull = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function answerText(q: Question, a: AnswerValue | undefined) {
  if (a === undefined || (typeof a === 'string' && !a.trim()) || (Array.isArray(a) && a.length === 0)) return '—'
  if (q.type === 'file') return (a as StoredFile[]).map((f) => f.name).join(', ')
  if (Array.isArray(a)) return (a as string[]).join(', ')
  if (q.type === 'date') return new Date(a + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return a
}

export function SubmissionDetail() {
  const { id } = useParams<{ id: string }>()
  const hydrated = useHydrated()
  const { submissions, clients, projects } = useDB()
  const s = submissions.find((x) => x.id === id)
  const client = clients.find((c) => c.id === s?.clientId)
  const project = projects.find((p) => p.submissionId === id)
  const [projectOpen, setProjectOpen] = useState(false)

  useEffect(() => {
    if (s && !s.read) markSubmissionRead(s.id)
  }, [s])

  if (!hydrated) return null
  if (!s)
    return (
      <div className="p-10 text-center">
        <p className="font-medium text-app-text">This submission doesn&apos;t exist</p>
        <Link href="/dashboard/submissions" className="d-btn mt-4">Back to Submissions</Link>
      </div>
    )

  const copySummary = async () => {
    const text = [
      `${s.briefTitle}`,
      `Client: ${client?.name ?? ''}${client?.email ? ` <${client.email}>` : ''}`,
      `Submitted: ${fmtFull(s.submittedAt)}`,
      '',
      ...s.questions.map((q) => `${q.label}\n${answerText(q, s.answers[q.id])}\n`),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      toast('Summary copied')
    } catch {}
  }

  const set = (st: typeof s.status) => {
    setSubmissionStatus([s.id], st)
    toast(st === 'In Review' ? 'Marked as reviewed' : `Submission ${st.toLowerCase()}`)
  }

  return (
    <div className="flex min-h-full flex-col">
      <Topbar crumb="Submissions" />
      {s.sample && (
        <div className="border-b border-app-line bg-amber-500/10 px-6 py-2 text-sm text-app-text">Sample submission, added from Settings or the empty Submissions page.</div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 px-6 pb-5 pt-6">
        <div className="flex items-start gap-3">
          <Link href="/dashboard/submissions" aria-label="Back to submissions" className="mt-1 rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-app-text">{client?.name ?? 'Submission'}</h1>
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusClass[s.status]}`}>{s.status}</span>
            </div>
            <p className="mt-1 text-sm text-app-muted">
              {s.briefTitle}, submitted {fmtFull(s.submittedAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={copySummary} className="d-btn">
            <Copy className="h-4 w-4" aria-hidden /> Copy summary
          </button>
          {s.status === 'New' && <button type="button" onClick={() => set('In Review')} className="d-btn">Mark as reviewed</button>}
          {(s.status === 'New' || s.status === 'In Review') && (
            <>
              <button type="button" onClick={() => set('Rejected')} className="d-btn text-red-500">Reject</button>
              <button type="button" onClick={() => set('Accepted')} className="d-btn-primary"><Check className="h-4 w-4" aria-hidden /> Accept</button>
            </>
          )}
          {(s.status === 'Accepted' || s.status === 'Rejected') && (
            <button type="button" onClick={() => set('In Review')} className="d-btn">Move back to review</button>
          )}
        </div>
      </div>

      <div className="grid flex-1 gap-6 px-6 pb-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Answers" className="h-fit rounded-xl border border-app-line bg-app-card">
          <dl className="divide-y divide-app-line">
            {s.questions.map((q) => {
              const a = s.answers[q.id]
              return (
                <div key={q.id} className="px-5 py-4">
                  <dt className="text-sm text-app-muted">{q.label}</dt>
                  <dd className="mt-1 text-app-text">
                    {q.type === 'file' && Array.isArray(a) && a.length ? (
                      <span className="mt-1 flex flex-wrap gap-2">
                        {(a as StoredFile[]).map((f, i) =>
                          f.id ? (
                            <a
                              key={f.id}
                              href={`/dashboard/submissions/${s.id}/files/${f.id}`}
                              download
                              className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-lg border border-app-line px-3 py-2 text-sm transition hover:border-accent"
                            >
                              <Paperclip className="h-4 w-4 shrink-0 text-app-muted" aria-hidden />
                              <span className="truncate">{f.name}</span>
                              <span className="shrink-0 text-xs text-app-muted">{fmtSize(f.size)}</span>
                              <Download className="h-4 w-4 shrink-0 text-app-muted" aria-label="Download" />
                            </a>
                          ) : (
                            <span key={i} className="inline-flex items-center gap-2 rounded-lg border border-app-line px-3 py-2 text-sm">
                              <Paperclip className="h-4 w-4 text-app-muted" aria-hidden /> {f.name}
                              <span className="text-xs text-app-muted">{s.sample ? 'Sample' : 'File not saved'}</span>
                            </span>
                          ),
                        )}
                      </span>
                    ) : Array.isArray(a) && a.length && q.type !== 'file' ? (
                      <span className="flex flex-wrap gap-1.5">
                        {(a as string[]).map((v) => <span key={v} className="d-tag">{v}</span>)}
                      </span>
                    ) : (
                      answerText(q, a)
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
          <p className="border-t border-app-line px-5 py-3 text-xs text-app-muted">
            Shown with the questions exactly as they were when the client submitted.
          </p>
        </section>

        <aside className="h-fit space-y-4">
          {client && (
            <div className="rounded-xl border border-app-line bg-app-card p-5">
              <h2 className="font-medium text-app-text">Client</h2>
              <Link href={`/dashboard/clients/${client.id}`} className="mt-3 block text-app-text hover:underline">{client.name}</Link>
              {client.email && <p className="mt-1 text-sm text-app-muted">{client.email}</p>}
              {client.phone && <p className="text-sm text-app-muted">{client.phone}</p>}
            </div>
          )}
          <div className="rounded-xl border border-app-line bg-app-card p-5">
            <h2 className="font-medium text-app-text">Next step</h2>
            {project ? (
              <>
                <p className="mt-2 text-sm text-app-muted">A project was created from this submission.</p>
                <Link href={`/dashboard/projects/${project.id}`} className="d-btn mt-4 w-full py-2">
                  <FolderOpen className="h-4 w-4" aria-hidden /> Open {project.name}
                </Link>
              </>
            ) : s.status === 'Accepted' ? (
              <>
                <p className="mt-2 text-sm text-app-muted">Create a project with this client and brief already filled in.</p>
                <button type="button" onClick={() => setProjectOpen(true)} className="d-btn-primary mt-4 w-full py-2">
                  <FolderPlus className="h-4 w-4" aria-hidden /> Create project
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-app-muted">Accept the brief to turn it into a project.</p>
                <button type="button" onClick={() => set('Accepted')} className="d-btn mt-4 w-full py-2">Accept brief</button>
              </>
            )}
          </div>
        </aside>
      </div>

      <ProjectFormModal
        open={projectOpen}
        onClose={() => setProjectOpen(false)}
        prefill={{
          name: `${client?.name ?? 'Client'}: ${s.briefTitle.replace(/ brief.*$/i, '')}`,
          clientName: client?.name,
          clientEmail: client?.email,
          clientId: client?.id,
          briefId: s.briefId,
          submissionId: s.id,
        }}
      />
    </div>
  )
}
