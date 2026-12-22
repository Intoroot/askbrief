'use client'

import { useState } from 'react'
import { Check, ExternalLink, MessageSquareText } from 'lucide-react'
import { isHttpsUrl } from '@/lib/store/db'
import { decideReview, type getPublicReview } from '@/app/actions/public'

type ReviewData = NonNullable<Awaited<ReturnType<typeof getPublicReview>>>

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function StateMsg({ title, body }: { title: string; body: string }) {
  return (
    <div className="px-6 py-16 text-center">
      <p className="font-medium text-gray-900">{title}</p>
      <p className="mt-1 text-sm text-gray-500">{body}</p>
    </div>
  )
}

export function PublicReview({ token, data }: { token: string; data: ReviewData | null }) {
  const [mode, setMode] = useState<'view' | 'changes'>('view')
  const [feedback, setFeedback] = useState('')
  const [refUrl, setRefUrl] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [justDone, setJustDone] = useState<null | 'approved' | 'changes'>(null)

  if (!data) return <StateMsg title="This review link isn’t available" body="The link may be wrong, or it was revoked. Contact the person who sent it." />
  if (data.status === 'Revoked') return <StateMsg title="This link was closed" body="The person who shared it revoked this review. Ask them for an updated link." />
  if (data.status === 'Superseded') return <StateMsg title="A newer version is available" body="This version has been replaced. Ask the sender for the latest review link." />

  const review = data
  const freelancer = review.createdBy || 'Your freelancer'

  const approve = async () => {
    if (submitting) return
    setErr(null)
    setSubmitting(true)
    const res = await decideReview(token, { type: 'approve' })
    if (res === 'ok') setJustDone('approved')
    else setErr(res === 'closed' ? 'This review has already been decided.' : 'Something went wrong — refresh and try again.')
    setSubmitting(false)
  }

  const requestChanges = async () => {
    if (submitting) return
    if (!feedback.trim()) return setErr('Please describe the changes you’d like.')
    if (refUrl.trim() && !isHttpsUrl(refUrl)) return setErr('The reference link must start with https://.')
    setErr(null)
    setSubmitting(true)
    const res = await decideReview(token, { type: 'changes', feedback, referenceUrl: refUrl || undefined })
    if (res === 'ok') setJustDone('changes')
    else if (res === 'needs-feedback') setErr('Please describe the changes you’d like.')
    else setErr('This review has already been decided.')
    setSubmitting(false)
  }

  if (justDone) {
    const approved = justDone === 'approved'
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <span className={`flex h-14 w-14 items-center justify-center rounded-full ${approved ? 'bg-brand-50 text-brand-700' : 'bg-amber-50 text-amber-700'}`}>
          {approved ? <Check className="h-7 w-7" aria-hidden /> : <MessageSquareText className="h-7 w-7" aria-hidden />}
        </span>
        <h2 className="mt-5 text-xl font-semibold text-gray-900">{approved ? 'Approved — thank you' : 'Changes sent'}</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-gray-600">
          {approved ? `${freelancer} has your approval for “${review.title}”.` : `${freelancer} will see your feedback on “${review.title}” and follow up.`}
        </p>
        <p className="mt-6 text-xs text-gray-500">You can close this page.</p>
      </div>
    )
  }

  const decided = review.status === 'Approved' || review.status === 'Changes Requested'

  return (
    <div className="flex flex-col px-5 py-6 sm:px-7">
      <Header freelancer={freelancer} />

      <p className="mt-6 text-xs font-medium uppercase tracking-wide text-gray-400">{review.projectName ?? 'Project'} · Version {review.version}</p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight text-gray-900">{review.title}</h1>
      {review.message && <p className="mt-2 text-sm leading-relaxed text-gray-600">{review.message}</p>}

      <a
        href={review.workUrl}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:border-gray-400"
      >
        <ExternalLink className="h-4 w-4" aria-hidden /> Open the work
      </a>

      {decided ? (
        <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
          {review.status === 'Approved' ? (
            <p className="font-medium text-gray-900">You approved this version{review.decidedAt ? ` on ${fmt(review.decidedAt)}` : ''}.</p>
          ) : (
            <>
              <p className="font-medium text-gray-900">You requested changes{review.decidedAt ? ` on ${fmt(review.decidedAt)}` : ''}.</p>
              {review.feedback && <p className="mt-1 whitespace-pre-wrap text-gray-600">{review.feedback}</p>}
            </>
          )}
          <p className="mt-2 text-xs text-gray-500">{freelancer} will send a new version if anything else changes.</p>
        </div>
      ) : mode === 'view' ? (
        <div className="mt-7 space-y-3">
          <p className="text-sm text-gray-600">When you’ve looked at the work, approve it or ask for changes.</p>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => { setErr(null); setMode('changes') }} className="btn-secondary flex-1 py-2.5">
              Request changes
            </button>
            <button type="button" onClick={approve} disabled={submitting} className="btn-primary flex-1 py-2.5">
              {submitting ? 'Approving…' : 'Approve'}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-7 space-y-3">
          <label className="block text-sm font-medium text-gray-900">
            What would you like changed? <span className="text-red-600">*</span>
            <textarea
              autoFocus
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              placeholder="Share the changes you’d like…"
              className="mt-2 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            />
          </label>
          <label className="block text-sm font-medium text-gray-900">
            Reference link <span className="font-normal text-gray-500">(optional)</span>
            <input
              value={refUrl}
              onChange={(e) => setRefUrl(e.target.value)}
              placeholder="https://…"
              className="mt-2 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            />
          </label>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={() => { setErr(null); setMode('view') }} className="btn-secondary flex-1 py-2.5">
              Back
            </button>
            <button type="button" onClick={requestChanges} disabled={submitting} className="btn-primary flex-[2] py-2.5">
              {submitting ? 'Sending…' : 'Send feedback'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Header({ freelancer }: { freelancer: string }) {
  const initials = freelancer
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-800 text-xs font-semibold text-white">{initials || '?'}</span>
      <div className="leading-tight">
        <p className="text-sm font-medium text-gray-900">{freelancer}</p>
      </div>
    </div>
  )
}
