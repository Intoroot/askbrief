'use client'

/**
 * Client data store, backed by PostgreSQL via server actions (app/actions/data.ts).
 *
 * The whole workspace is loaded once into an in-memory cache and exposed through useDB().
 * Mutations call server actions, then refresh the cache. Data is shared across devices
 * because the source of truth is the database, not the browser.
 */

import { useSyncExternalStore } from 'react'
import type { Question } from '@/lib/briefs/types'
import * as api from '@/app/actions/data'

export type BriefStatus = 'draft' | 'published' | 'archived'
export type Brief = {
  id: string
  templateSlug: string
  title: string
  description: string
  questions: Question[]
  tags?: string[]
  status: BriefStatus
  token?: string
  expiresAt?: string | null
  createdAt: string
  updatedAt: string
  publishedAt?: string
}

export type SubmissionStatus = 'New' | 'In Review' | 'Accepted' | 'Rejected'
/** `id` is missing on sample data and on submissions made before files were stored. */
export type StoredFile = { id?: string; name: string; size: number }
export type AnswerValue = string | string[] | StoredFile[]
export type Submission = {
  id: string
  briefId: string
  briefTitle: string
  questions: Question[]
  answers: Record<string, AnswerValue>
  clientId: string
  status: SubmissionStatus
  read: boolean
  submittedAt: string
  sample?: boolean
}

export const GENDERS = ['Female', 'Male'] as const
export type Gender = (typeof GENDERS)[number]
export const CONTACT_METHODS = ['Email', 'Phone', 'SMS'] as const
export type ContactMethod = (typeof CONTACT_METHODS)[number]
export type Client = {
  id: string
  name: string
  email?: string
  phone?: string
  company?: string
  dob?: string
  gender?: Gender
  contactMethod?: ContactMethod
  notes?: string
  createdAt: string
}

export type ProjectStatus = 'New' | 'In Progress' | 'On Hold' | 'Completed'
export type Project = {
  id: string
  name: string
  clientId?: string
  description: string
  status: ProjectStatus
  startDate: string
  deadline?: string
  briefId?: string
  submissionId?: string
  notes: string
  pinned?: boolean
  cover?: string
  tags?: string[]
  createdAt: string
  updatedAt: string
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Completed'
export const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Completed']
export type TaskPriority = 'Low' | 'Medium' | 'High'
export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High']

export type Task = {
  id: string
  name: string
  assignee?: string
  clientId?: string
  projectId?: string
  dueDate?: string
  duration?: number
  billable?: boolean
  priority: TaskPriority
  status: TaskStatus
  draft?: boolean
  description: string
  createdAt: string
  updatedAt: string
}

export type ReviewStatus = 'Pending Review' | 'Changes Requested' | 'Approved' | 'Superseded' | 'Revoked'
export const REVIEW_STATUSES: ReviewStatus[] = ['Pending Review', 'Changes Requested', 'Approved', 'Superseded', 'Revoked']

export type Review = {
  id: string
  projectId: string
  clientId?: string
  version: number
  title: string
  workUrl: string
  message?: string
  token: string
  status: ReviewStatus
  feedback?: string
  referenceUrl?: string
  createdBy: string
  createdAt: string
  decidedAt?: string
  revokedAt?: string
}

export type Profile = {
  name: string
  title: string
  bio: string
  photo?: string
  phone?: string
  links: { label: string; url: string }[]
  visible: boolean
}

export type NotificationKind = 'Submissions' | 'Projects' | 'Team' | 'Account & Security'
export type AppNotification = { id: string; kind: NotificationKind; text: string; href: string; read: boolean; createdAt: string }
export type Activity = { id: string; text: string; href?: string; createdAt: string }

export type EmailPrefs = { submissions: boolean; projects: boolean; team: boolean }

export type DB = {
  version: 1
  briefs: Brief[]
  submissions: Submission[]
  clients: Client[]
  projects: Project[]
  tasks: Task[]
  reviews: Review[]
  profile: Profile
  notifications: AppNotification[]
  activity: Activity[]
  emailPrefs: EmailPrefs
}


const emptyDB = (): DB => ({
  version: 1,
  briefs: [],
  submissions: [],
  clients: [],
  projects: [],
  tasks: [],
  reviews: [],
  profile: { name: '', title: '', bio: '', links: [], visible: true },
  notifications: [],
  activity: [],
  emailPrefs: { submissions: true, projects: true, team: true },
})

// ---------- store (server-backed) ----------

const listeners = new Set<() => void>()
const SERVER_DB = emptyDB() // stable reference for getServerSnapshot (avoids render loop)
let cache: DB = emptyDB()
let loaded = false
let inflight: Promise<void> | null = null

const emit = () => listeners.forEach((l) => l())

async function refresh(): Promise<void> {
  try {
    cache = await api.loadDB()
    loaded = true
  } catch {
    // Unauthenticated or transient error: keep whatever we have.
  }
  emit()
}

function ensureLoaded() {
  if (loaded || inflight) return
  inflight = refresh().finally(() => {
    inflight = null
  })
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  ensureLoaded()
  return () => {
    listeners.delete(cb)
  }
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, () => cache, () => SERVER_DB)
}

/** True once the workspace has been loaded from the database. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => loaded, () => false)
}

// ---------- pure helpers ----------

export const nowIso = () => new Date().toISOString()
export const uid = () => crypto.randomUUID()

export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export const isExpired = (b: Brief) => !!b.expiresAt && new Date(b.expiresAt).getTime() < Date.now()
export const isActiveBrief = (b: Brief) => b.status === 'published' && !isExpired(b)
export const isActiveProject = (p: Project) => p.status !== 'Completed'

export const isHttpsUrl = (u: string) => {
  try {
    return new URL(u.trim()).protocol === 'https:'
  } catch {
    return false
  }
}

export const reviewsForProject = (reviews: Review[], projectId: string) =>
  reviews.filter((r) => r.projectId === projectId).sort((a, b) => b.version - a.version)
export const latestReview = (reviews: Review[], projectId: string) => reviewsForProject(reviews, projectId)[0]

export function isTaskOverdue(t: Task, now = Date.now()): boolean {
  if (!t.dueDate || t.status === 'Completed') return false
  return new Date(t.dueDate + 'T23:59:59').getTime() < now
}

// ---------- mutations (call server, then refresh) ----------

async function run<T>(p: Promise<T>): Promise<T> {
  const out = await p
  await refresh()
  return out
}

// briefs
export const createBriefFromTemplate = (slug: string) => run(api.createBriefFromTemplate(slug))
export const createBlankBrief = () => run(api.createBlankBrief())
export const saveBrief = (id: string, patch: Pick<Brief, 'title' | 'description' | 'questions' | 'tags'>) => run(api.saveBrief(id, patch))
export const publishBrief = (id: string) => run(api.publishBrief(id))
export const setBriefExpiry = (id: string, expiresAt: string | null) => run(api.setBriefExpiry(id, expiresAt))
export const archiveBriefs = (ids: string[]) => run(api.archiveBriefs(ids))
export const unarchiveBrief = (id: string) => run(api.unarchiveBrief(id))
export const duplicateBrief = (id: string) => run(api.duplicateBrief(id))
export const deleteBrief = (id: string) => run(api.deleteBrief(id))
export const deleteBriefs = (ids: string[]) => run(api.deleteBriefs(ids))
export const unpublishBriefs = (ids: string[]) => run(api.unpublishBriefs(ids))

// submissions
export const setSubmissionStatus = (ids: string[], status: SubmissionStatus) => run(api.setSubmissionStatus(ids, status))
export const markSubmissionRead = (id: string) => run(api.markSubmissionRead(id))

// projects
export type ProjectInput = Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'notes' | 'clientId'> & {
  clientName: string
  clientEmail?: string
  clientId?: string
}
export const createProject = (input: ProjectInput) => run(api.createProject(input))
export const updateProject = (id: string, patch: Partial<Project>) => run(api.updateProject(id, patch))
export const deleteProject = (id: string) => run(api.deleteProject(id))
export const toggleProjectPin = (id: string) => run(api.toggleProjectPin(id))

// tasks
export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>
export const createTask = (input: TaskInput) => run(api.createTask(input))
export const updateTask = (id: string, patch: Partial<Task>) => run(api.updateTask(id, patch))
export const deleteTask = (id: string) => run(api.deleteTask(id))

// reviews
export const createReview = (input: { projectId: string; title: string; workUrl: string; message?: string }) => run(api.createReview(input))
export const revokeReview = (id: string) => run(api.revokeReview(id))

// clients
export const updateClient = (id: string, patch: Partial<Client>) => run(api.updateClient(id, patch))
export const addClient = (input: Parameters<typeof api.addClient>[0]) => run(api.addClient(input))
export const deleteClients = (ids: string[]) => run(api.deleteClients(ids))
export const restoreClient = (client: Client) => run(api.restoreClient(client))

// profile / prefs / notifications
export const saveProfile = (p: Profile) => run(api.saveProfile(p))
export const markNotificationsRead = (ids?: string[]) => run(api.markNotificationsRead(ids))
export const saveEmailPrefs = (p: EmailPrefs) => run(api.saveEmailPrefs(p))

// sample / reset
export const loadSampleData = () => run(api.loadSampleData())
export const resetLocalData = (password: string) => run(api.resetData(password))
