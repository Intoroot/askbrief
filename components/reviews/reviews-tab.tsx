'use client'

import { useState } from 'react'
import { Copy, ExternalLink, Link2, MessageSquareText, Plus, ShieldOff } from 'lucide-react'
import { createReview, isHttpsUrl, reviewsForProject, revokeReview, useDB, type Project, type Review } from '@/lib/store/db'
import { ConfirmModal, Modal, fieldClass } from '@/components/ui/modal'
import { toast } from '@/components/ui/toast'
import { LOCAL_LINK_NOTE, clientLink, linkIsLocalOnly } from '@/lib/public-url'
import { ReviewStatusBadge } from './review-status'

const reviewUrl = (token: string) => clientLink(`/r/${token}`)
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const copyLink = async (token: string) => {
  try {
    await navigator.clipboard.writeText(reviewUrl(token))
    toast(linkIsLocalOnly() ? LOCAL_LINK_NOTE : 'Review link copied')
  } catch {
    /* clipboard blocked */
  }
}

export function ReviewsTab({ project }: { project: Project }) {
  const { reviews, clients } = useDB()
  const list = reviewsForProject(reviews, project.id)
  const client = clients.find((c) => c.id === project.clientId)
  const [open, setOpen] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-medium text-app-text">Client reviews</h2>
          <p className="text-sm text-app-muted">
            Share work {client ? <span className="text-app-text">with {client.name}</span> : ''} for approval and keep every version’s feedback.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="d-btn-primary">
          <Plus className="h-4 w-4" aria-hidden /> New review
        </button>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-app-line px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-app-line bg-app-card text-accent">
            <Link2 className="h-5 w-5" aria-hidden />
          </span>
          <p className="mt-4 font-medium text-app-text">No reviews yet</p>
          <p className="mt-1 max-w-sm text-sm text-app-muted">
            Create a review to share a link to your work (Figma, Drive, a site…) and collect approval or change requests — the client needs no account.
          </p>
          <button type="button" onClick={() => setOpen(true)} className="d-btn-primary mt-5">
            <Plus className="h-4 w-4" aria-hidden /> New review
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <ReviewCard key={r.id} r={r} />
          ))}
        </ul>
      )}

      <NewReviewModal open={open} onClose={() => setOpen(false)} projectId={project.id} />
    </div>
  )
}

function ReviewCard({ r }: { r: Review }) {
  const canShare = r.status === 'Pending Review'
  const canRevoke = r.status === 'Pending Review'
  return (
    <li className="rounded-xl border border-app-line bg-app-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-app-hover px-1.5 py-0.5 text-xs font-medium text-app-muted">v{r.version}</span>
            <p className="truncate font-medium text-app-text">{r.title}</p>
          </div>
          <p className="mt-1 text-xs text-app-muted">
            Shared by {r.createdBy} · {fmt(r.createdAt)}
          </p>
        </div>
        <ReviewStatusBadge status={r.status} />
      </div>

      <a
        href={r.workUrl}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-3 inline-flex max-w-full items-center gap-1.5 text-sm text-accent hover:underline"
      >
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="truncate">{r.workUrl}</span>
      </a>

      {r.message && <p className="mt-2 text-sm text-app-muted">“{r.message}”</p>}

      {r.status === 'Changes Requested' && r.feedback && (
        <div className="mt-3 rounded-lg border border-app-line bg-app-raised p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-app-text">
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden /> Client feedback
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-app-text">{r.feedback}</p>
          {r.referenceUrl && (
            <a href={r.referenceUrl} target="_blank" rel="noreferrer noopener" className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-accent hover:underline">
              <ExternalLink className="h-3 w-3" aria-hidden /> Reference link
            </a>
          )}
          {r.decidedAt && <p className="mt-1.5 text-xs text-app-muted">{fmt(r.decidedAt)}</p>}
        </div>
      )}
      {r.status === 'Approved' && (
        <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400">Approved by the client{r.decidedAt ? ` · ${fmt(r.decidedAt)}` : ''}.</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-app-line pt-3">
        {canShare && (
          <button type="button" onClick={() => copyLink(r.token)} className="d-btn py-1.5">
            <Copy className="h-3.5 w-3.5" aria-hidden /> Copy link
          </button>
        )}
        {canRevoke && <RevokeButton r={r} />}
        {r.status === 'Revoked' && <span className="text-xs text-app-muted">Link revoked{r.revokedAt ? ` · ${fmt(r.revokedAt)}` : ''}</span>}
        {r.status === 'Superseded' && <span className="text-xs text-app-muted">Replaced by a newer version</span>}
      </div>
    </li>
  )
}

function RevokeButton({ r }: { r: Review }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setConfirm(true)} className="d-btn py-1.5 text-red-500">
        <ShieldOff className="h-3.5 w-3.5" aria-hidden /> Revoke link
      </button>
      <ConfirmModal
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          revokeReview(r.id)
          toast('Review link revoked')
        }}
        title="Revoke this review link?"
        text="The client link stops working immediately and can’t be undone. Create a new version to share the work again."
        confirmLabel="Revoke link"
        danger
      />
    </>
  )
}

function NewReviewModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId: string }) {
  return (
    <Modal open={open} onClose={onClose} title="New client review" wide>
      {open && <NewReviewForm onClose={onClose} projectId={projectId} />}
    </Modal>
  )
}

function NewReviewForm({ onClose, projectId }: { onClose: () => void; projectId: string }) {
  const [title, setTitle] = useState('')
  const [workUrl, setWorkUrl] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setError('Give the review a title.')
    if (!isHttpsUrl(workUrl)) return setError('Enter a valid https:// link to the work.')
    const res = await createReview({ projectId, title, workUrl, message })
    if (res.error || !res.token) return setError(res.error ?? 'Could not create the review.')
    setToken(res.token)
    toast('Review created')
  }

  if (token) {
    const url = reviewUrl(token)
    return (
      <div className="space-y-4">
        <p className="text-sm text-app-muted">Share this link with your client. They can review the work and approve or request changes — no account needed.</p>
        <div className="flex items-center gap-2 rounded-lg border border-app-line bg-app-card p-2">
          <input readOnly value={url} aria-label="Client review link" className="w-full bg-transparent px-2 text-sm text-app-text outline-none" />
          <button type="button" onClick={() => copyLink(token)} className="d-btn-primary py-1.5">
            <Copy className="h-3.5 w-3.5" aria-hidden /> Copy
          </button>
        </div>
        <p className="text-xs text-app-muted">
          Make sure your client can open the work link — set sharing on Figma/Drive/etc. yourself. askbrief never changes those permissions or opens the link for you.
        </p>
        <div className="flex justify-end border-t border-app-line pt-4">
          <button type="button" onClick={onClose} className="d-btn py-2">
            Done
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-medium text-app-text">
        Review title
        <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Homepage design — round 1" className={fieldClass} />
      </label>
      <label className="block text-sm font-medium text-app-text">
        Work link <span className="font-normal text-app-muted">(Figma, Drive, a site…)</span>
        <input value={workUrl} onChange={(e) => setWorkUrl(e.target.value)} placeholder="https://figma.com/file/…" className={fieldClass} />
      </label>
      <label className="block text-sm font-medium text-app-text">
        Message to the client <span className="font-normal text-app-muted">(optional)</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Here’s the first draft — let me know what you think." className={fieldClass + ' resize-none'} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-app-line pt-4">
        <button type="button" onClick={onClose} className="d-btn py-2">
          Cancel
        </button>
        <button type="submit" className="d-btn-primary py-2">
          Create review
        </button>
      </div>
    </form>
  )
}
