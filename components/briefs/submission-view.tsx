'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Copy, Download, FolderPlus, Paperclip } from 'lucide-react'
import { SAMPLE_SUBMISSION } from '@/lib/sample/submission'
import { Topbar } from '@/components/app/topbar'

type Status = 'New' | 'In Review' | 'Accepted' | 'Rejected'

const statusStyle: Record<Status, string> = {
  New: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  'In Review': 'bg-amber-500/15 text-amber-700',
  Accepted: 'bg-accent/15 text-accent',
  Rejected: 'bg-red-500/15 text-red-600',
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })

export function SubmissionView() {
  const s = SAMPLE_SUBMISSION
  const [status, setStatus] = useState<Status>('New')
  const [copied, setCopied] = useState(false)
  const title = s.answers[0].value as string

  const copySummary = async () => {
    const text = [
      `${s.briefTitle}: ${title}`,
      `Client: ${s.client.name} <${s.client.email}>`,
      '',
      ...s.answers.map((a) => `${a.label}\n${Array.isArray(a.value) ? a.value.join(', ') : a.value}\n`),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked; nothing else to do.
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <Topbar crumb="Submissions" />
      <div className="border-b border-app-line bg-amber-500/10 px-6 py-2 text-sm text-app-text">
        Sample submission. Real ones appear here once briefs can be published.
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4 px-6 pb-5 pt-6">
        <div className="flex items-start gap-3">
          <Link href="/dashboard/submissions" aria-label="Back to submissions" className="mt-1 rounded-lg p-1.5 text-app-muted hover:bg-app-hover hover:text-app-text">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-app-text">{title}</h1>
              <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${statusStyle[status]}`}>{status}</span>
            </div>
            <p className="mt-1 text-sm text-app-muted">
              {s.briefTitle}, submitted {fmtDate(s.submittedAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={copySummary} className="d-btn">
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? 'Copied' : 'Copy summary'}
          </button>
          {status === 'New' && (
            <button type="button" onClick={() => setStatus('In Review')} className="d-btn">Mark as reviewed</button>
          )}
          {status !== 'Rejected' && status !== 'Accepted' && (
            <>
              <button type="button" onClick={() => setStatus('Rejected')} className="d-btn text-red-500">Reject</button>
              <button type="button" onClick={() => setStatus('Accepted')} className="d-btn-primary">Accept</button>
            </>
          )}
          {(status === 'Accepted' || status === 'Rejected') && (
            <button type="button" onClick={() => setStatus('In Review')} className="d-btn">Undo</button>
          )}
        </div>
      </div>

      <div className="grid flex-1 gap-6 px-6 pb-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Answers" className="rounded-xl border border-app-line bg-app-card">
          <dl className="divide-y divide-app-line">
            {s.answers.map((a) => (
              <div key={a.label} className="px-5 py-4">
                <dt className="text-sm text-app-muted">{a.label}</dt>
                <dd className="mt-1 text-app-text">
                  {Array.isArray(a.value) ? (
                    <span className="flex flex-wrap gap-1.5">
                      {a.value.map((v) => <span key={v} className="d-tag">{v}</span>)}
                    </span>
                  ) : (
                    a.value
                  )}
                </dd>
              </div>
            ))}
            <div className="px-5 py-4">
              <dt className="text-sm text-app-muted">Logos or references you like</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {s.files.map((f) => (
                  <span key={f.name} className="inline-flex items-center gap-2 rounded-lg border border-app-line px-3 py-2 text-sm text-app-text">
                    <Paperclip className="h-4 w-4 text-app-muted" aria-hidden />
                    {f.name}
                    <span className="text-xs text-app-muted">{f.size}</span>
                    <Download className="h-4 w-4 text-app-muted" aria-label="Download (available with real files)" />
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="h-fit space-y-4">
          <div className="rounded-xl border border-app-line bg-app-card p-5">
            <h2 className="font-medium text-app-text">Client</h2>
            <p className="mt-3 text-app-text">{s.client.name}</p>
            <p className="mt-1 text-sm text-app-muted">{s.client.email}</p>
            <p className="text-sm text-app-muted">{s.client.phone}</p>
          </div>
          <div className="rounded-xl border border-app-line bg-app-card p-5">
            <h2 className="font-medium text-app-text">Next step</h2>
            <p className="mt-2 text-sm text-app-muted">
              {status === 'Accepted'
                ? 'Create a project with this client and brief already filled in.'
                : 'Accept the brief to turn it into a project.'}
            </p>
            {status === 'Accepted' ? (
              <Link href="/dashboard/projects" className="d-btn-primary mt-4 w-full py-2">
                <FolderPlus className="h-4 w-4" aria-hidden /> Create project
              </Link>
            ) : (
              <button type="button" onClick={() => setStatus('Accepted')} className="d-btn mt-4 w-full py-2">
                Accept brief
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
