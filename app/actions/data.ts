'use server'

import { randomBytes } from 'crypto'
import { query, queryOne, tx } from '@/lib/db'
import { requireWorkspaceId } from '@/lib/server/workspace'
import { getSession } from '@/lib/session'
import { verifyPassword } from '@/lib/password'
import { deleteWorkspaceUploads } from '@/lib/server/uploads'
import { getTemplate } from '@/lib/briefs/templates'
import type {
  DB, Brief, Submission, Client, Project, Task, Review, Profile,
  AppNotification, Activity, EmailPrefs, SubmissionStatus, AnswerValue,
  ProjectInput, TaskInput, Gender, ContactMethod,
} from '@/lib/store/db'
import type { Question } from '@/lib/briefs/types'

const SUBMISSION_STATUSES = new Set(['New', 'In Review', 'Accepted', 'Rejected'])
const PROJECT_STATUSES = new Set(['New', 'In Progress', 'On Hold', 'Completed'])
const TASK_STATUSES = new Set(['To Do', 'In Progress', 'Review', 'Completed'])
const TASK_PRIORITIES = new Set(['Low', 'Medium', 'High'])

// ---------- helpers ----------

const stripControl = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '')
const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : undefined)
function newToken() {
  return randomBytes(16).toString('base64url')
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapBrief = (r: any): Brief => ({
  id: r.id, templateSlug: r.template_slug, title: r.title, description: r.description,
  questions: r.questions as Question[], tags: r.tags ?? [], status: r.status, token: r.token ?? undefined,
  expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null,
  createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
  publishedAt: iso(r.published_at),
})
const mapSubmission = (r: any): Submission => ({
  id: r.id, briefId: r.brief_id, briefTitle: r.brief_title, questions: r.questions as Question[],
  answers: r.answers as Record<string, AnswerValue>, clientId: r.client_id, status: r.status,
  read: r.read, submittedAt: new Date(r.submitted_at).toISOString(), sample: r.sample || undefined,
})
const mapClient = (r: any): Client => ({
  id: r.id, name: r.name, email: r.email ?? undefined, phone: r.phone ?? undefined, company: r.company ?? undefined,
  dob: r.dob ?? undefined, gender: (r.gender ?? undefined) as Gender | undefined,
  contactMethod: (r.contact_method ?? undefined) as ContactMethod | undefined, notes: r.notes ?? undefined,
  createdAt: new Date(r.created_at).toISOString(),
})
const mapProject = (r: any): Project => ({
  id: r.id, name: r.name, clientId: r.client_id ?? undefined, description: r.description, status: r.status,
  startDate: r.start_date, deadline: r.deadline ?? undefined, briefId: r.brief_id ?? undefined,
  submissionId: r.submission_id ?? undefined, notes: r.notes, pinned: r.pinned || undefined, cover: r.cover ?? undefined,
  tags: r.tags ?? [], createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
})
const mapTask = (r: any): Task => ({
  id: r.id, name: r.name, assignee: r.assignee ?? undefined, clientId: r.client_id ?? undefined,
  projectId: r.project_id ?? undefined, dueDate: r.due_date ?? undefined, duration: r.duration ?? undefined,
  billable: r.billable || undefined, priority: r.priority, status: r.status, draft: r.draft || undefined,
  description: r.description, createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
})
const mapReview = (r: any): Review => ({
  id: r.id, projectId: r.project_id, clientId: r.client_id ?? undefined, version: r.version, title: r.title,
  workUrl: r.work_url, message: r.message ?? undefined, token: r.token, status: r.status, feedback: r.feedback ?? undefined,
  referenceUrl: r.reference_url ?? undefined, createdBy: r.created_by, createdAt: new Date(r.created_at).toISOString(),
  decidedAt: iso(r.decided_at), revokedAt: iso(r.revoked_at),
})
/* eslint-enable @typescript-eslint/no-explicit-any */

async function log(ws: string, text: string, href?: string) {
  await query('INSERT INTO activity (workspace_id, text, href) VALUES ($1,$2,$3)', [ws, text, href ?? null])
  await query(`DELETE FROM activity WHERE workspace_id=$1 AND id NOT IN (SELECT id FROM activity WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 50)`, [ws])
}
async function notify(ws: string, kind: string, text: string, href: string) {
  await query('INSERT INTO notifications (workspace_id, kind, text, href) VALUES ($1,$2,$3,$4)', [ws, kind, text, href])
  await query(`DELETE FROM notifications WHERE workspace_id=$1 AND id NOT IN (SELECT id FROM notifications WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 500)`, [ws])
}

// ---------- load whole workspace ----------

export async function loadDB(): Promise<DB> {
  const ws = await requireWorkspaceId()
  const [briefs, submissions, clients, projects, tasks, reviews, profile, notifications, activity, prefs] = await Promise.all([
    query('SELECT * FROM briefs WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 500', [ws]),
    query('SELECT * FROM submissions WHERE workspace_id=$1 ORDER BY submitted_at DESC LIMIT 1000', [ws]),
    query('SELECT * FROM clients WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 2000', [ws]),
    query('SELECT * FROM projects WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 500', [ws]),
    query('SELECT * FROM tasks WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 2000', [ws]),
    query('SELECT * FROM reviews WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 1000', [ws]),
    queryOne('SELECT * FROM profiles WHERE workspace_id=$1', [ws]),
    query('SELECT * FROM notifications WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 200', [ws]),
    query('SELECT * FROM activity WHERE workspace_id=$1 ORDER BY created_at DESC LIMIT 50', [ws]),
    queryOne('SELECT * FROM email_prefs WHERE workspace_id=$1', [ws]),
  ])
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const prof: Profile = profile
    ? { name: (profile as any).name, title: (profile as any).title, bio: (profile as any).bio, photo: (profile as any).photo ?? undefined, phone: (profile as any).phone ?? undefined, links: (profile as any).links ?? [], visible: (profile as any).visible }
    : { name: '', title: '', bio: '', links: [], visible: true }
  const ep: EmailPrefs = prefs
    ? { submissions: (prefs as any).submissions, projects: (prefs as any).projects, team: (prefs as any).team }
    : { submissions: true, projects: true, team: true }
  return {
    version: 1,
    briefs: briefs.map(mapBrief),
    submissions: submissions.map(mapSubmission),
    clients: clients.map(mapClient),
    projects: projects.map(mapProject),
    tasks: tasks.map(mapTask),
    reviews: reviews.map(mapReview),
    profile: prof,
    notifications: notifications.map((r: any) => ({ id: r.id, kind: r.kind, text: r.text, href: r.href, read: r.read, createdAt: new Date(r.created_at).toISOString() })) as AppNotification[],
    activity: activity.map((r: any) => ({ id: r.id, text: r.text, href: r.href ?? undefined, createdAt: new Date(r.created_at).toISOString() })) as Activity[],
    emailPrefs: ep,
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

// ---------- briefs ----------

export async function createBriefFromTemplate(slug: string): Promise<string | null> {
  const t = getTemplate(slug)
  if (!t) return null
  const ws = await requireWorkspaceId()
  const row = await queryOne<{ id: string }>(
    `INSERT INTO briefs (workspace_id, template_slug, title, description, questions, status)
     VALUES ($1,$2,$3,$4,$5,'draft') RETURNING id`,
    [ws, slug, t.content.title, t.content.description, JSON.stringify(t.content.questions)],
  )
  await log(ws, `Created a ${t.name} draft`, `/dashboard/briefs/${row!.id}`)
  return row!.id
}

export async function createBlankBrief(): Promise<string> {
  const ws = await requireWorkspaceId()
  const q: Question[] = [{ id: randomBytes(8).toString('hex'), type: 'short_text', label: '', required: false }]
  const row = await queryOne<{ id: string }>(
    `INSERT INTO briefs (workspace_id, template_slug, title, description, questions, tags, status)
     VALUES ($1,'','','',$2,'{}','draft') RETURNING id`,
    [ws, JSON.stringify(q)],
  )
  await log(ws, 'Created a custom brief draft', `/dashboard/briefs/${row!.id}`)
  return row!.id
}

export async function saveBrief(id: string, patch: Pick<Brief, 'title' | 'description' | 'questions' | 'tags'>): Promise<void> {
  patch = { ...patch, title: stripControl(patch.title), description: stripControl(patch.description),
    questions: patch.questions.map((q) => ({ ...q, label: q.label ? stripControl(q.label) : q.label,
      help: q.help ? stripControl(q.help) : q.help, options: q.options?.map(stripControl) })) }
  if (patch.title.length > 500 || patch.description.length > 10_000) return
  if (JSON.stringify(patch.questions).length > 500_000) return
  if ((patch.tags?.length ?? 0) > 50) return
  if (patch.tags?.some((t) => typeof t !== 'string' || t.length > 100)) return
  if (patch.tags) patch = { ...patch, tags: patch.tags.map(stripControl) }
  const ws = await requireWorkspaceId()
  await query(
    `UPDATE briefs SET title=$1, description=$2, questions=$3, tags=$4, updated_at=now() WHERE id=$5 AND workspace_id=$6`,
    [patch.title, patch.description, JSON.stringify(patch.questions), patch.tags ?? [], id, ws],
  )
}

export async function publishBrief(id: string): Promise<string | null> {
  const ws = await requireWorkspaceId()
  const b = await queryOne<{ questions: Question[]; status: string; token: string | null }>('SELECT questions, status, token FROM briefs WHERE id=$1 AND workspace_id=$2', [id, ws])
  if (!b) return 'This brief no longer exists.'
  if (!b.questions.length) return 'Add at least one question before publishing.'
  if (b.questions.some((q) => !q.label?.trim())) return 'Every question needs text before publishing.'
  const first = b.status !== 'published'
  const token = b.token ?? newToken()
  await query(
    `UPDATE briefs SET status='published', token=$1, published_at=COALESCE(published_at, now()), updated_at=now() WHERE id=$2 AND workspace_id=$3`,
    [token, id, ws],
  )
  if (first) {
    const t = await queryOne<{ title: string }>('SELECT title FROM briefs WHERE id=$1 AND workspace_id=$2', [id, ws])
    await log(ws, `Published ${t?.title ?? 'a brief'}`, `/dashboard/briefs/${id}`)
  }
  return null
}

export async function setBriefExpiry(id: string, expiresAt: string | null): Promise<void> {
  if (expiresAt !== null && isNaN(Date.parse(expiresAt))) return
  const ws = await requireWorkspaceId()
  await query('UPDATE briefs SET expires_at=$1 WHERE id=$2 AND workspace_id=$3', [expiresAt, id, ws])
}

export async function archiveBriefs(ids: string[]): Promise<void> {
  if (!ids.length || ids.length > 500) return
  const ws = await requireWorkspaceId()
  await query(`UPDATE briefs SET status='archived' WHERE workspace_id=$1 AND id = ANY($2::uuid[])`, [ws, ids])
  await log(ws, ids.length === 1 ? 'Archived a brief' : `Archived ${ids.length} briefs`)
}

export async function unarchiveBrief(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query(`UPDATE briefs SET status = CASE WHEN token IS NULL THEN 'draft' ELSE 'published' END WHERE id=$1 AND workspace_id=$2`, [id, ws])
}

export async function duplicateBrief(id: string): Promise<string | null> {
  const ws = await requireWorkspaceId()
  const src = await queryOne<{ title: string; template_slug: string; description: string; questions: Question[]; tags: string[] }>(
    'SELECT title, template_slug, description, questions, tags FROM briefs WHERE id=$1 AND workspace_id=$2', [id, ws])
  if (!src) return null
  const row = await queryOne<{ id: string }>(
    `INSERT INTO briefs (workspace_id, template_slug, title, description, questions, tags, status)
     VALUES ($1,$2,$3,$4,$5,$6,'draft') RETURNING id`,
    [ws, src.template_slug, `${src.title} (copy)`, src.description, JSON.stringify(src.questions), src.tags],
  )
  await log(ws, `Duplicated ${src.title}`, `/dashboard/briefs/${row!.id}`)
  return row!.id
}

export async function deleteBrief(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query('DELETE FROM briefs WHERE id=$1 AND workspace_id=$2', [id, ws])
}

export async function deleteBriefs(ids: string[]): Promise<void> {
  if (!ids.length || ids.length > 500) return
  const ws = await requireWorkspaceId()
  await query('DELETE FROM briefs WHERE workspace_id=$1 AND id = ANY($2::uuid[])', [ws, ids])
  await log(ws, ids.length === 1 ? 'Deleted a brief' : `Deleted ${ids.length} briefs`)
}

export async function unpublishBriefs(ids: string[]): Promise<void> {
  if (!ids.length || ids.length > 500) return
  const ws = await requireWorkspaceId()
  const res = await query(`UPDATE briefs SET status='archived' WHERE workspace_id=$1 AND id = ANY($2::uuid[]) AND status='published' RETURNING id`, [ws, ids])
  if (res.length) await log(ws, res.length === 1 ? 'Unpublished a brief' : `Unpublished ${res.length} briefs`)
}

// ---------- submissions ----------

export async function setSubmissionStatus(ids: string[], status: SubmissionStatus): Promise<void> {
  if (!SUBMISSION_STATUSES.has(status)) return
  if (!ids.length || ids.length > 500) return
  const ws = await requireWorkspaceId()
  await query('UPDATE submissions SET status=$1 WHERE workspace_id=$2 AND id = ANY($3::uuid[])', [status, ws, ids])
  if (status === 'Accepted' || status === 'Rejected') await log(ws, ids.length === 1 ? `${status} a submission` : `${status} ${ids.length} submissions`)
}

export async function markSubmissionRead(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query('UPDATE submissions SET read=true WHERE id=$1 AND workspace_id=$2', [id, ws])
}

// ---------- projects ----------

export async function createProject(input: ProjectInput): Promise<{ id?: string; error?: string }> {
  input = { ...input, name: stripControl(input.name), description: input.description ? stripControl(input.description) : input.description,
    startDate: input.startDate ? stripControl(input.startDate) : input.startDate, deadline: input.deadline ? stripControl(input.deadline) : input.deadline }
  if (!PROJECT_STATUSES.has(input.status)) return { error: 'Invalid project status.' }
  if (input.cover && (!isDataUrl(input.cover) || input.cover.length > MAX_PHOTO_BYTES)) return { error: 'Cover image is invalid or too large.' }
  if (input.name.length > 500) return { error: 'Project name is too long.' }
  if ((input.description?.length ?? 0) > 50_000) return { error: 'Description is too long.' }
  if ((input.tags?.length ?? 0) > 50 || input.tags?.some((t) => typeof t !== 'string' || t.length > 100)) return { error: 'Tags are invalid.' }
  if (input.tags) input = { ...input, tags: input.tags.map(stripControl) }
  if ((input.clientName?.length ?? 0) > 200) return { error: 'Client name is too long.' }
  if ((input.clientEmail?.length ?? 0) > 320) return { error: 'Client email is too long.' }
  const ws = await requireWorkspaceId()
  let clientId = input.clientId
  if (clientId) {
    const c = await queryOne<{ id: string }>('SELECT id FROM clients WHERE id=$1 AND workspace_id=$2', [clientId, ws])
    if (!c) clientId = undefined
  }
  if (!clientId && input.clientName.trim()) {
    const email = input.clientEmail ? stripControl(input.clientEmail.trim()) : undefined
    const existing = email ? await queryOne<{ id: string }>('SELECT id FROM clients WHERE workspace_id=$1 AND lower(email)=lower($2)', [ws, email]) : null
    if (existing) clientId = existing.id
    else {
      const c = await queryOne<{ id: string }>('INSERT INTO clients (workspace_id, name, email) VALUES ($1,$2,$3) RETURNING id', [ws, stripControl(input.clientName.trim()), email || null])
      clientId = c!.id
    }
  }
  if (input.briefId) {
    const b = await queryOne<{ id: string }>('SELECT id FROM briefs WHERE id=$1 AND workspace_id=$2', [input.briefId, ws])
    if (!b) input.briefId = undefined
  }
  if (input.submissionId) {
    const s = await queryOne<{ id: string }>('SELECT id FROM submissions WHERE id=$1 AND workspace_id=$2', [input.submissionId, ws])
    if (!s) input.submissionId = undefined
  }
  const row = await queryOne<{ id: string }>(
    `INSERT INTO projects (workspace_id, name, client_id, description, status, start_date, deadline, brief_id, submission_id, pinned, cover, tags)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [ws, input.name, clientId ?? null, input.description ?? '', input.status, input.startDate ?? '', input.deadline ?? null,
     input.briefId ?? null, input.submissionId ?? null, input.pinned ?? false, input.cover ?? null, input.tags ?? []],
  )
  await log(ws, `Created project ${input.name}`, `/dashboard/projects/${row!.id}`)
  return { id: row!.id }
}

export async function updateProject(id: string, patch: Partial<Project>): Promise<void> {
  if (patch.name !== undefined) patch = { ...patch, name: stripControl(patch.name) }
  if (patch.description !== undefined) patch = { ...patch, description: stripControl(patch.description) }
  if (patch.notes !== undefined) patch = { ...patch, notes: patch.notes ? stripControl(patch.notes) : patch.notes }
  if (patch.status !== undefined && !PROJECT_STATUSES.has(patch.status)) return
  if (patch.cover && (!isDataUrl(patch.cover) || patch.cover.length > MAX_PHOTO_BYTES)) return
  if (patch.name !== undefined && patch.name.length > 500) return
  if (patch.notes !== undefined && patch.notes.length > 50_000) return
  if (patch.tags !== undefined && ((patch.tags?.length ?? 0) > 50 || patch.tags?.some((t: unknown) => typeof t !== 'string' || (t as string).length > 100))) return
  if (patch.tags) patch = { ...patch, tags: patch.tags!.map(stripControl) }
  const ws = await requireWorkspaceId()
  const cur = await queryOne<{ name: string; status: string }>('SELECT name, status FROM projects WHERE id=$1 AND workspace_id=$2', [id, ws])
  if (!cur) return
  if (patch.clientId) {
    const c = await queryOne<{ id: string }>('SELECT id FROM clients WHERE id=$1 AND workspace_id=$2', [patch.clientId, ws])
    if (!c) return
  }
  if (patch.briefId) {
    const b = await queryOne<{ id: string }>('SELECT id FROM briefs WHERE id=$1 AND workspace_id=$2', [patch.briefId, ws])
    if (!b) return
  }
  if (patch.submissionId) {
    const s = await queryOne<{ id: string }>('SELECT id FROM submissions WHERE id=$1 AND workspace_id=$2', [patch.submissionId, ws])
    if (!s) return
  }
  const fields: Record<string, string> = {
    name: 'name', clientId: 'client_id', description: 'description', status: 'status', startDate: 'start_date',
    deadline: 'deadline', briefId: 'brief_id', submissionId: 'submission_id', notes: 'notes', pinned: 'pinned', cover: 'cover', tags: 'tags',
  }
  const sets: string[] = []
  const vals: unknown[] = []
  let i = 1
  for (const [k, col] of Object.entries(fields)) {
    if (k in patch) { sets.push(`${col}=$${i++}`); vals.push((patch as Record<string, unknown>)[k] ?? null) }
  }
  sets.push('updated_at=now()')
  vals.push(id, ws)
  await query(`UPDATE projects SET ${sets.join(', ')} WHERE id=$${i++} AND workspace_id=$${i}`, vals)
  if (patch.status && patch.status !== cur.status) await log(ws, `Moved ${cur.name} to ${patch.status}`, `/dashboard/projects/${id}`)
}

export async function deleteProject(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query('DELETE FROM projects WHERE id=$1 AND workspace_id=$2', [id, ws]) // reviews cascade via FK
}

export async function toggleProjectPin(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query('UPDATE projects SET pinned = NOT pinned WHERE id=$1 AND workspace_id=$2', [id, ws])
}

// ---------- tasks ----------

export async function createTask(input: TaskInput): Promise<string> {
  input = { ...input, name: stripControl(input.name), assignee: input.assignee ? stripControl(input.assignee) : input.assignee,
    description: input.description ? stripControl(input.description) : input.description, dueDate: input.dueDate ? stripControl(input.dueDate) : input.dueDate }
  if (!TASK_STATUSES.has(input.status)) return ''
  if (!TASK_PRIORITIES.has(input.priority)) return ''
  if (input.name.length > 500) return ''
  if ((input.description?.length ?? 0) > 50_000) return ''
  if (input.duration != null && (typeof input.duration !== 'number' || !Number.isFinite(input.duration))) return ''
  const ws = await requireWorkspaceId()
  if (input.clientId) {
    const c = await queryOne<{ id: string }>('SELECT id FROM clients WHERE id=$1 AND workspace_id=$2', [input.clientId, ws])
    if (!c) input.clientId = undefined
  }
  if (input.projectId) {
    const p = await queryOne<{ id: string }>('SELECT id FROM projects WHERE id=$1 AND workspace_id=$2', [input.projectId, ws])
    if (!p) input.projectId = undefined
  }
  const row = await queryOne<{ id: string }>(
    `INSERT INTO tasks (workspace_id, name, assignee, client_id, project_id, due_date, duration, billable, priority, status, draft, description)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [ws, input.name, input.assignee ?? null, input.clientId ?? null, input.projectId ?? null, input.dueDate ?? null,
     input.duration ?? null, input.billable ?? false, input.priority, input.status, input.draft ?? false, input.description ?? ''],
  )
  await log(ws, `Created task ${input.name}`, '/dashboard/tasks')
  return row!.id
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<void> {
  if (patch.name !== undefined) patch = { ...patch, name: stripControl(patch.name) }
  if (patch.assignee !== undefined) patch = { ...patch, assignee: patch.assignee ? stripControl(patch.assignee) : patch.assignee }
  if (patch.description !== undefined) patch = { ...patch, description: patch.description ? stripControl(patch.description) : patch.description }
  if (patch.status !== undefined && !TASK_STATUSES.has(patch.status)) return
  if (patch.priority !== undefined && !TASK_PRIORITIES.has(patch.priority)) return
  if (patch.name !== undefined && patch.name.length > 500) return
  if (patch.description !== undefined && patch.description.length > 50_000) return
  const ws = await requireWorkspaceId()
  const cur = await queryOne<{ name: string; status: string }>('SELECT name, status FROM tasks WHERE id=$1 AND workspace_id=$2', [id, ws])
  if (!cur) return
  if (patch.clientId) {
    const c = await queryOne<{ id: string }>('SELECT id FROM clients WHERE id=$1 AND workspace_id=$2', [patch.clientId, ws])
    if (!c) return
  }
  if (patch.projectId) {
    const p = await queryOne<{ id: string }>('SELECT id FROM projects WHERE id=$1 AND workspace_id=$2', [patch.projectId, ws])
    if (!p) return
  }
  const fields: Record<string, string> = {
    name: 'name', assignee: 'assignee', clientId: 'client_id', projectId: 'project_id', dueDate: 'due_date',
    duration: 'duration', billable: 'billable', priority: 'priority', status: 'status', draft: 'draft', description: 'description',
  }
  const sets: string[] = []
  const vals: unknown[] = []
  let i = 1
  for (const [k, col] of Object.entries(fields)) {
    if (k in patch) { sets.push(`${col}=$${i++}`); vals.push((patch as Record<string, unknown>)[k] ?? null) }
  }
  sets.push('updated_at=now()')
  vals.push(id, ws)
  await query(`UPDATE tasks SET ${sets.join(', ')} WHERE id=$${i++} AND workspace_id=$${i}`, vals)
  if (patch.status && patch.status !== cur.status) await log(ws, `Moved task ${cur.name} to ${patch.status}`, '/dashboard/tasks')
}

export async function deleteTask(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query('DELETE FROM tasks WHERE id=$1 AND workspace_id=$2', [id, ws])
}

// ---------- reviews ----------

function isSafeUrl(u: string): boolean {
  try {
    const url = new URL(u.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export async function createReview(input: { projectId: string; title: string; workUrl: string; message?: string }): Promise<{ id?: string; token?: string; error?: string }> {
  const ws = await requireWorkspaceId()
  const project = await queryOne<{ client_id: string | null }>('SELECT client_id FROM projects WHERE id=$1 AND workspace_id=$2', [input.projectId, ws])
  if (!project) return { error: 'This project no longer exists.' }
  const title = stripControl(input.title.trim())
  const workUrl = input.workUrl.trim()
  if (!title) return { error: 'Give the review a title.' }
  if (title.length > 500) return { error: 'The title is too long.' }
  if (workUrl.length > 2048) return { error: 'The work link is too long.' }
  if (!isSafeUrl(workUrl)) return { error: 'The work link must be an http:// or https:// URL.' }
  const message = input.message ? stripControl(input.message.trim()) : null
  if (message && message.length > 5000) return { error: 'The message is too long.' }
  const createdBy = (await queryOne<{ name: string }>('SELECT name FROM profiles WHERE workspace_id=$1', [ws]))?.name || 'You'
  return tx(async (c) => {
    await c.query('SELECT id FROM projects WHERE id=$1 AND workspace_id=$2 FOR UPDATE', [input.projectId, ws])
    await c.query(`UPDATE reviews SET status='Superseded' WHERE workspace_id=$1 AND project_id=$2 AND status='Pending Review'`, [ws, input.projectId])
    const v = await c.query<{ v: number }>('SELECT COALESCE(MAX(version),0)+1 AS v FROM reviews WHERE project_id=$1', [input.projectId])
    const token = newToken()
    const r = await c.query<{ id: string }>(
      `INSERT INTO reviews (workspace_id, project_id, client_id, version, title, work_url, message, token, status, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Pending Review',$9) RETURNING id`,
      [ws, input.projectId, project.client_id, v.rows[0].v, title, workUrl, message, token, createdBy],
    )
    await c.query('INSERT INTO activity (workspace_id, text, href) VALUES ($1,$2,$3)', [ws, `Shared ${title} (v${v.rows[0].v}) for review`, `/dashboard/projects/${input.projectId}`])
    return { id: r.rows[0].id, token }
  })
}

export async function revokeReview(id: string): Promise<void> {
  const ws = await requireWorkspaceId()
  await query(`UPDATE reviews SET status='Revoked', revoked_at=now() WHERE id=$1 AND workspace_id=$2 AND status='Pending Review'`, [id, ws])
}

// ---------- clients ----------

export async function updateClient(id: string, patch: Partial<Client>): Promise<void> {
  if (patch.name !== undefined) patch = { ...patch, name: stripControl(patch.name) }
  if (patch.email !== undefined) patch = { ...patch, email: stripControl(patch.email) }
  if (patch.phone !== undefined) patch = { ...patch, phone: patch.phone ? stripControl(patch.phone) : patch.phone }
  if (patch.company !== undefined) patch = { ...patch, company: patch.company ? stripControl(patch.company) : patch.company }
  if (patch.notes !== undefined) patch = { ...patch, notes: patch.notes ? stripControl(patch.notes) : patch.notes }
  if (patch.dob !== undefined) patch = { ...patch, dob: patch.dob ? stripControl(patch.dob) : patch.dob }
  if (patch.gender !== undefined) patch = { ...patch, gender: patch.gender ? stripControl(patch.gender) as typeof patch.gender : patch.gender }
  if (patch.contactMethod !== undefined) patch = { ...patch, contactMethod: patch.contactMethod ? stripControl(patch.contactMethod) as typeof patch.contactMethod : patch.contactMethod }
  if (patch.name !== undefined && patch.name.length > 200) return
  if (patch.email !== undefined && patch.email.length > 320) return
  if (patch.phone !== undefined && (patch.phone?.length ?? 0) > 50) return
  if (patch.company !== undefined && (patch.company?.length ?? 0) > 200) return
  if (patch.notes !== undefined && patch.notes.length > 10_000) return
  const ws = await requireWorkspaceId()
  const fields: Record<string, string> = { name: 'name', email: 'email', phone: 'phone', company: 'company', dob: 'dob', gender: 'gender', contactMethod: 'contact_method', notes: 'notes' }
  const sets: string[] = []
  const vals: unknown[] = []
  let i = 1
  for (const [k, col] of Object.entries(fields)) {
    if (k in patch) { sets.push(`${col}=$${i++}`); vals.push((patch as Record<string, unknown>)[k] ?? null) }
  }
  if (!sets.length) return
  vals.push(id, ws)
  await query(`UPDATE clients SET ${sets.join(', ')} WHERE id=$${i++} AND workspace_id=$${i}`, vals)
}

export async function addClient(input: { name: string; email?: string; phone?: string; company?: string; dob?: string; gender?: Gender; contactMethod?: ContactMethod; notes?: string }): Promise<string | null> {
  const name = stripControl(input.name.trim())
  if (!name || name.length > 200) return null
  if ((input.email?.length ?? 0) > 320) return null
  if ((input.phone?.length ?? 0) > 50) return null
  if ((input.company?.length ?? 0) > 200) return null
  if ((input.notes?.length ?? 0) > 10_000) return null
  const ws = await requireWorkspaceId()
  const row = await queryOne<{ id: string }>(
    `INSERT INTO clients (workspace_id, name, email, phone, company, dob, gender, contact_method, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [ws, name, input.email ? stripControl(input.email.trim()) || null : null, input.phone ? stripControl(input.phone.trim()) || null : null,
     input.company ? stripControl(input.company.trim()) || null : null, input.dob ? stripControl(input.dob.trim()) || null : null,
     input.gender ? stripControl(input.gender) || null : null, input.contactMethod ? stripControl(input.contactMethod) || null : null, input.notes ? stripControl(input.notes.trim()) || null : null],
  )
  await log(ws, `Added client ${name}`, `/dashboard/clients/${row!.id}`)
  return row!.id
}

export async function deleteClients(ids: string[]): Promise<void> {
  if (!ids.length || ids.length > 500) return
  const ws = await requireWorkspaceId()
  await query('DELETE FROM clients WHERE workspace_id=$1 AND id = ANY($2::uuid[])', [ws, ids])
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function restoreClient(client: Client): Promise<void> {
  if (!UUID_RE.test(client.id)) return
  client = { ...client, name: stripControl(client.name), email: client.email ? stripControl(client.email) : client.email,
    phone: client.phone ? stripControl(client.phone) : client.phone, company: client.company ? stripControl(client.company) : client.company,
    notes: client.notes ? stripControl(client.notes) : client.notes,
    dob: client.dob ? stripControl(client.dob) : client.dob, gender: client.gender ? stripControl(client.gender) as Gender : client.gender,
    contactMethod: client.contactMethod ? stripControl(client.contactMethod) as ContactMethod : client.contactMethod }
  if (client.name.length > 200) return
  if ((client.email?.length ?? 0) > 320) return
  if ((client.phone?.length ?? 0) > 50) return
  if ((client.company?.length ?? 0) > 200) return
  if ((client.notes?.length ?? 0) > 10_000) return
  const ws = await requireWorkspaceId()
  await query(
    `INSERT INTO clients (id, workspace_id, name, email, phone, company, dob, gender, contact_method, notes, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
    [client.id, ws, client.name, client.email ?? null, client.phone ?? null, client.company ?? null, client.dob ?? null,
     client.gender ?? null, client.contactMethod ?? null, client.notes ?? null, client.createdAt],
  )
}

// ---------- profile / prefs / notifications ----------

const MAX_PHOTO_BYTES = 768 * 1024
const MAX_TEXT_LENGTH = 10_000

function isDataUrl(s: string): boolean {
  return /^data:image\/(png|jpeg|webp|gif);base64,/.test(s)
}

export async function saveProfile(p: Profile): Promise<void> {
  p = { ...p, name: stripControl(p.name), title: stripControl(p.title), bio: stripControl(p.bio), phone: p.phone ? stripControl(p.phone) : p.phone }
  if (typeof p.visible !== 'boolean') return
  if (!Array.isArray(p.links) || p.links.length > 20) return
  if (p.photo && (!isDataUrl(p.photo) || p.photo.length > MAX_PHOTO_BYTES)) return
  if (p.name.length > 200 || p.title.length > 200 || p.bio.length > 2000 || (p.phone?.length ?? 0) > 50) return
  if (JSON.stringify(p.links).length > MAX_TEXT_LENGTH) return
  for (const link of p.links) {
    if (typeof link.label !== 'string' || typeof link.url !== 'string') return
    if (stripControl(link.label).length > 200) return
    if (link.url && !isSafeUrl(link.url)) return
  }
  p = { ...p, links: p.links.map((l) => ({ ...l, label: stripControl(l.label) })) }
  const ws = await requireWorkspaceId()
  await query(
    `INSERT INTO profiles (workspace_id, name, title, bio, photo, phone, links, visible)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (workspace_id) DO UPDATE SET name=$2, title=$3, bio=$4, photo=$5, phone=$6, links=$7, visible=$8`,
    [ws, p.name, p.title, p.bio, p.photo ?? null, p.phone ?? null, JSON.stringify(p.links), p.visible],
  )
}

export async function markNotificationsRead(ids?: string[]): Promise<void> {
  if (ids && ids.length > 500) return
  const ws = await requireWorkspaceId()
  if (ids) await query('UPDATE notifications SET read=true WHERE workspace_id=$1 AND id = ANY($2::uuid[])', [ws, ids])
  else await query('UPDATE notifications SET read=true WHERE workspace_id=$1', [ws])
}

export async function saveEmailPrefs(p: EmailPrefs): Promise<void> {
  if (typeof p.submissions !== 'boolean' || typeof p.projects !== 'boolean' || typeof p.team !== 'boolean') return
  const ws = await requireWorkspaceId()
  await query(
    `INSERT INTO email_prefs (workspace_id, submissions, projects, team) VALUES ($1,$2,$3,$4)
     ON CONFLICT (workspace_id) DO UPDATE SET submissions=$2, projects=$3, team=$4`,
    [ws, p.submissions, p.projects, p.team],
  )
}

// ---------- sample / reset ----------

export async function loadSampleData(): Promise<void> {
  const ws = await requireWorkspaceId()
  const existing = await queryOne<{ id: string }>('SELECT id FROM briefs WHERE workspace_id=$1 AND title=$2 LIMIT 1', [ws, 'Logo design brief (sample)'])
  if (existing) return
  const t = getTemplate('logo-design')
  if (!t) return
  const token = newToken()
  const brief = await queryOne<{ id: string }>(
    `INSERT INTO briefs (workspace_id, template_slug, title, description, questions, status, token, published_at)
     VALUES ($1,$2,$3,$4,$5,'published',$6, now()) RETURNING id`,
    [ws, t.slug, 'Logo design brief (sample)', t.content.description, JSON.stringify(t.content.questions), token],
  )
  const client = await queryOne<{ id: string }>(
    'INSERT INTO clients (workspace_id, name, email, phone) VALUES ($1,$2,$3,$4) RETURNING id',
    [ws, 'Atlas Coffee Roasters', 'youssef@atlascoffee.ma', '+212 6 12 34 56 78'],
  )
  const answers = { q1: 'Atlas Coffee Roasters', q2: 'Small-batch roastery and café in Marrakech.', q3: 'Locals and visitors who care where their coffee comes from.', q4: ['Warm', 'Crafted'], q5: 'Earthy browns and terracotta. No neon.', q7: 'All of these', q8: '2027-03-01', q9: 'youssef@atlascoffee.ma' }
  const sub = await queryOne<{ id: string }>(
    `INSERT INTO submissions (workspace_id, brief_id, brief_title, questions, answers, client_id, status, sample)
     VALUES ($1,$2,$3,$4,$5,$6,'New', true) RETURNING id`,
    [ws, brief!.id, 'Logo design brief (sample)', JSON.stringify(t.content.questions), JSON.stringify(answers), client!.id],
  )
  await notify(ws, 'Submissions', 'Atlas Coffee Roasters submitted Logo design brief (sample)', `/dashboard/submissions/${sub!.id}`)
  await log(ws, 'Added sample data')
}

export async function resetData(password: string): Promise<{ error?: string }> {
  if (!password || password.length > 128) return { error: 'Password is required.' }
  const session = await getSession()
  if (!session) return { error: 'Not authenticated.' }
  const user = await queryOne<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [session.userId])
  if (!user || !(await verifyPassword(password, user.password_hash))) return { error: 'Incorrect password.' }
  const ws = await requireWorkspaceId()
  const briefs = await query<{ id: string }>('SELECT id FROM briefs WHERE workspace_id=$1', [ws])
  await tx(async (c) => {
    await c.query('DELETE FROM reviews WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM tasks WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM submissions WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM projects WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM briefs WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM clients WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM notifications WHERE workspace_id=$1', [ws])
    await c.query('DELETE FROM activity WHERE workspace_id=$1', [ws])
  })
  await deleteWorkspaceUploads(ws, briefs.map((b) => b.id))
  return {}
}
