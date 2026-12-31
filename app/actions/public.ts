'use server'

import { query, queryOne, tx } from '@/lib/db'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/client-ip'
import { claimPending, isFileId, pendingSize } from '@/lib/server/uploads'
import { MAX_FILES_PER_QUESTION } from '@/lib/briefs/types'
import type { BriefContent } from '@/lib/briefs/types'
import type { Question } from '@/lib/briefs/types'
import type { AnswerValue, Review, StoredFile } from '@/lib/store/db'

const stripControl = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '')

export type PublicBrief = {
  title: string
  description: string
  questions: Question[]
  closed: boolean
  profile: { name: string; title?: string; photo?: string }
} & BriefContent

/** Load a published brief by its public token, plus the author's public profile. No auth. */
export async function getPublicBrief(token: string): Promise<PublicBrief | null> {
  const b = await queryOne<{ workspace_id: string; title: string; description: string; questions: Question[]; status: string; expires_at: Date | null }>(
    'SELECT workspace_id, title, description, questions, status, expires_at FROM briefs WHERE token=$1',
    [token],
  )
  if (!b || b.status !== 'published') return null
  const p = await queryOne<{ name: string; title: string; photo: string | null; visible: boolean }>(
    'SELECT name, title, photo, visible FROM profiles WHERE workspace_id=$1',
    [b.workspace_id],
  )
  const closed = !!b.expires_at && new Date(b.expires_at).getTime() < Date.now()
  return {
    title: b.title,
    description: b.description,
    questions: b.questions,
    closed,
    profile: {
      name: p?.visible && p.name ? p.name : 'Your designer',
      title: p?.visible ? p.title || undefined : undefined,
      photo: p?.visible ? p.photo || undefined : undefined,
    },
  }
}

const firstOf = (qs: Question[], answers: Record<string, AnswerValue>, type: Question['type']) => {
  const q = qs.find((x) => x.type === type && typeof answers[x.id] === 'string' && (answers[x.id] as string).trim())
  return q ? (answers[q.id] as string).trim() : undefined
}

const MAX_ANSWER_LENGTH = 10_000
const MAX_TOTAL_PAYLOAD = 500_000

/** Check the files in the answers against what was really uploaded. Returns null if one is missing or invalid. */
async function checkFiles(briefId: string, questions: Question[], answers: Record<string, AnswerValue>) {
  const fileQuestions = new Set(questions.filter((q) => q.type === 'file').map((q) => q.id))
  const checked: Record<string, AnswerValue> = {}
  const ids: string[] = []
  for (const [k, v] of Object.entries(answers)) {
    if (!fileQuestions.has(k)) {
      if (Array.isArray(v) && v.some((x) => typeof x !== 'string')) return null
      checked[k] = v
      continue
    }
    if (!Array.isArray(v) || v.length > MAX_FILES_PER_QUESTION) return null
    const files: StoredFile[] = []
    for (const f of v as StoredFile[]) {
      if (!f || !isFileId(f.id) || typeof f.name !== 'string' || ids.includes(f.id)) return null
      const size = await pendingSize(briefId, f.id)
      if (size === null) return null
      ids.push(f.id)
      files.push({ id: f.id, name: stripControl(f.name).replace(/[/\\]/g, '_').slice(0, 200) || 'file', size })
    }
    checked[k] = files
  }
  return { answers: checked, ids }
}

/** A client submits answers to a published brief. No auth — keyed by the brief token. */
export async function submitBrief(token: string, answers: Record<string, AnswerValue>): Promise<{ ok: boolean; reason?: 'files' }> {
  const ip = await getClientIp()
  const { ok: allowed } = rateLimit(`submit:${ip}`, 10, 15 * 60 * 1000)
  if (!allowed) return { ok: false }
  if (typeof answers !== 'object' || answers === null || Array.isArray(answers)) return { ok: false }
  const payload = JSON.stringify(answers)
  if (payload.length > MAX_TOTAL_PAYLOAD) return { ok: false }
  for (const [k, v] of Object.entries(answers)) {
    if (typeof k !== 'string') return { ok: false }
    if (typeof v === 'string') { if (v.length > MAX_ANSWER_LENGTH) return { ok: false } }
    else if (Array.isArray(v)) { if (v.some((s) => typeof s !== 'string' && typeof s !== 'object') || v.some((s) => typeof s === 'string' && s.length > MAX_ANSWER_LENGTH)) return { ok: false } }
    else return { ok: false }
  }
  const b = await queryOne<{ id: string; workspace_id: string; title: string; questions: Question[]; status: string; expires_at: Date | null }>(
    'SELECT id, workspace_id, title, questions, status, expires_at FROM briefs WHERE token=$1',
    [token],
  )
  if (!b || b.status !== 'published') return { ok: false }
  if (b.expires_at && new Date(b.expires_at).getTime() < Date.now()) return { ok: false }

  const files = await checkFiles(b.id, b.questions, answers)
  if (!files) return { ok: false, reason: 'files' }
  answers = files.answers

  const ws = b.workspace_id
  const email = stripControl(firstOf(b.questions, answers, 'email')?.slice(0, 320) ?? '')  || undefined
  const phone = stripControl(firstOf(b.questions, answers, 'phone')?.slice(0, 50) ?? '') || undefined
  const name = stripControl((firstOf(b.questions, answers, 'short_text') ?? email ?? 'New client').slice(0, 200))

  let putBack = async () => {}
  await tx(async (c) => {
    let clientId: string | undefined
    if (email) {
      const existing = await c.query<{ id: string }>('SELECT id FROM clients WHERE workspace_id=$1 AND lower(email)=lower($2) LIMIT 1', [ws, email])
      clientId = existing.rows[0]?.id
    }
    if (!clientId) {
      const ins = await c.query<{ id: string }>('INSERT INTO clients (workspace_id, name, email, phone) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id', [ws, name, email ?? null, phone ?? null])
      if (ins.rows[0]) {
        clientId = ins.rows[0].id
      } else if (email) {
        const retry = await c.query<{ id: string }>('SELECT id FROM clients WHERE workspace_id=$1 AND lower(email)=lower($2) LIMIT 1', [ws, email])
        clientId = retry.rows[0]?.id
      }
    }
    const sub = await c.query<{ id: string }>(
      `INSERT INTO submissions (workspace_id, brief_id, brief_title, questions, answers, client_id, status)
       VALUES ($1,$2,$3,$4,$5,$6,'New') RETURNING id`,
      [ws, b.id, b.title, JSON.stringify(b.questions), JSON.stringify(answers), clientId],
    )
    putBack = await claimPending(b.id, ws, sub.rows[0].id, files.ids)
    await c.query('INSERT INTO notifications (workspace_id, kind, text, href) VALUES ($1,$2,$3,$4)', [ws, 'Submissions', `${name} submitted ${b.title}`, `/dashboard/submissions/${sub.rows[0].id}`])
    await c.query(`DELETE FROM notifications WHERE workspace_id=$1 AND id NOT IN (SELECT id FROM notifications WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 500)`, [ws])
    await c.query('INSERT INTO activity (workspace_id, text, href) VALUES ($1,$2,$3)', [ws, `${name} submitted ${b.title}`, `/dashboard/submissions/${sub.rows[0].id}`])
    await c.query(`DELETE FROM activity WHERE workspace_id=$1 AND id NOT IN (SELECT id FROM activity WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 50)`, [ws])
  }).catch(async (e) => {
    await putBack()
    throw e
  })
  return { ok: true }
}

// ---------- client reviews (public) ----------

export async function getPublicReview(token: string): Promise<(Review & { clientName?: string; projectName?: string }) | null> {
  const r = await queryOne<Record<string, unknown>>(
    `SELECT rv.*, c.name AS client_name, p.name AS project_name
     FROM reviews rv LEFT JOIN clients c ON c.id = rv.client_id LEFT JOIN projects p ON p.id = rv.project_id
     WHERE rv.token=$1`, [token])
  if (!r) return null
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const x = r as any
  const redacted = x.status === 'Revoked' || x.status === 'Superseded'
  return {
    id: x.id, projectId: x.project_id, clientId: x.client_id ?? undefined, version: x.version, title: x.title,
    workUrl: redacted ? '' : x.work_url, message: redacted ? undefined : (x.message ?? undefined),
    token: x.token, status: x.status, feedback: x.feedback ?? undefined,
    referenceUrl: redacted ? undefined : (x.reference_url ?? undefined), createdBy: '', createdAt: new Date(x.created_at).toISOString(),
    decidedAt: x.decided_at ? new Date(x.decided_at).toISOString() : undefined,
    revokedAt: x.revoked_at ? new Date(x.revoked_at).toISOString() : undefined,
    clientName: x.client_name ?? undefined, projectName: x.project_name ?? undefined,
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export type ReviewDecision = { type: 'approve' } | { type: 'changes'; feedback: string; referenceUrl?: string }
export type DecisionResult = 'ok' | 'invalid' | 'closed' | 'needs-feedback'

function isSafeUrl(u: string): boolean {
  try {
    const url = new URL(u.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

const MAX_FEEDBACK_LENGTH = 5_000
const MAX_URL_LENGTH = 2_048

export async function decideReview(token: string, decision: ReviewDecision): Promise<DecisionResult> {
  const ip = await getClientIp()
  const { ok: allowed } = rateLimit(`review:${ip}`, 20, 15 * 60 * 1000)
  if (!allowed) return 'invalid'
  if (decision.type !== 'approve' && decision.type !== 'changes') return 'invalid'
  if (decision.type === 'changes') decision = { ...decision, feedback: stripControl(decision.feedback) }
  if (decision.type === 'changes' && !decision.feedback.trim()) return 'needs-feedback'
  if (decision.type === 'changes' && decision.feedback.length > MAX_FEEDBACK_LENGTH) return 'invalid'
  if (decision.type === 'changes' && decision.referenceUrl && decision.referenceUrl.length > MAX_URL_LENGTH) return 'invalid'
  if (decision.type === 'changes' && decision.referenceUrl && !isSafeUrl(decision.referenceUrl)) return 'invalid'
  return tx(async (c) => {
    const r = await c.query<{ id: string; workspace_id: string; project_id: string; title: string; version: number; client_id: string | null; status: string }>(
      `SELECT id, workspace_id, project_id, title, version, client_id, status FROM reviews WHERE token=$1 FOR UPDATE`, [token])
    const row = r.rows[0]
    if (!row) return 'invalid'
    if (row.status !== 'Pending Review') return 'closed'
    const who = row.client_id ? (await c.query<{ name: string }>('SELECT name FROM clients WHERE id=$1', [row.client_id])).rows[0]?.name ?? 'The client' : 'The client'
    if (decision.type === 'approve') {
      await c.query(`UPDATE reviews SET status='Approved', decided_at=now() WHERE id=$1`, [row.id])
      await c.query('INSERT INTO notifications (workspace_id, kind, text, href) VALUES ($1,$2,$3,$4)', [row.workspace_id, 'Projects', `${who} approved ${row.title} (v${row.version})`, `/dashboard/projects/${row.project_id}`])
    } else {
      await c.query(`UPDATE reviews SET status='Changes Requested', feedback=$2, reference_url=$3, decided_at=now() WHERE id=$1`, [row.id, decision.feedback.trim(), decision.referenceUrl?.trim() || null])
      await c.query('INSERT INTO notifications (workspace_id, kind, text, href) VALUES ($1,$2,$3,$4)', [row.workspace_id, 'Projects', `${who} requested changes on ${row.title} (v${row.version})`, `/dashboard/projects/${row.project_id}`])
    }
    await c.query(`DELETE FROM notifications WHERE workspace_id=$1 AND id NOT IN (SELECT id FROM notifications WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 500)`, [row.workspace_id])
    return 'ok'
  })
}
