'use client'

import { useSyncExternalStore } from 'react'

// TEMPORARY: until Workspaces live in the database, they are kept in this browser so
// the UI can be tried. Multiple workspaces are supported; each has its own data store
// (see lib/store/db.ts, keyed by the current workspace id).
const LIST_KEY = 'intoroot:workspaces'
const CURRENT_KEY = 'intoroot:current-workspace'
const OLD_KEY = 'intoroot:workspace'
const DRAFT_PREFIX = 'intoroot:draft:'
const CHECKLIST_KEY = 'intoroot:hide-checklist'
const WS_EVENT = 'intoroot:ws-changed'

export const SERVICE_TYPES = ['Design', 'Video Editing', 'Development', 'Photography', 'Marketing', 'Other'] as const
export type ServiceType = (typeof SERVICE_TYPES)[number]

export type LocalWorkspace = {
  id: string
  name: string
  /** Primary service (kept for backward compatibility; = serviceTypes[0]). */
  serviceType: ServiceType
  /** All services this workspace offers. A freelancer may pick one, an agency several. */
  serviceTypes?: ServiceType[]
  description?: string
  logo?: string // data URL, small images only
  createdAt: string
}

/** Maps a service to its template-library category. "Other" has no preferred category. */
export const SERVICE_CATEGORY: Record<ServiceType, string | null> = {
  Design: 'Design',
  'Video Editing': 'Video',
  Development: 'Web',
  Photography: 'Photography',
  Marketing: 'Marketing',
  Other: null,
}

/** The services a workspace offers (migrates the old single serviceType). */
export function serviceTypesOf(ws: LocalWorkspace | null | undefined): ServiceType[] {
  if (!ws) return []
  if (ws.serviceTypes && ws.serviceTypes.length) return ws.serviceTypes
  return ws.serviceType ? [ws.serviceType] : []
}

/** Template-library categories this workspace prefers, based on its services. */
export function preferredCategories(ws: LocalWorkspace | null | undefined): string[] {
  return Array.from(new Set(serviceTypesOf(ws).map((s) => SERVICE_CATEGORY[s]).filter((c): c is string => !!c)))
}

const listeners = new Set<() => void>()
const emit = () => {
  listeners.forEach((l) => l())
  try {
    window.dispatchEvent(new Event(WS_EVENT))
  } catch {
    /* no window (SSR) */
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage blocked or full */
  }
}
const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)

// Move the old single-workspace model into the list once, keeping its data.
let migrated = false
function ensureMigrated() {
  if (migrated) return
  migrated = true
  try {
    if (localStorage.getItem(LIST_KEY)) return
    const old = localStorage.getItem(OLD_KEY)
    if (old) {
      const w = JSON.parse(old) as Partial<LocalWorkspace>
      const id = w.id ?? uid()
      write(LIST_KEY, JSON.stringify([{ ...w, id }]))
      write(CURRENT_KEY, id)
      const oldDb = localStorage.getItem('intoroot:db')
      if (oldDb && !localStorage.getItem('intoroot:db:' + id)) write('intoroot:db:' + id, oldDb)
    } else {
      write(LIST_KEY, '[]')
    }
  } catch {
    /* ignore */
  }
}
if (typeof window !== 'undefined') ensureMigrated()

// ---------- workspaces list ----------

let listCache: { raw: string | null; value: LocalWorkspace[] } = { raw: null, value: [] }
function getWorkspaces(): LocalWorkspace[] {
  ensureMigrated()
  const raw = read(LIST_KEY)
  if (raw !== listCache.raw) {
    let value: LocalWorkspace[] = []
    try {
      value = raw ? (JSON.parse(raw) as LocalWorkspace[]) : []
    } catch {
      value = []
    }
    listCache = { raw, value }
  }
  return listCache.value
}

export function getCurrentWorkspaceId(): string | null {
  const list = getWorkspaces()
  const stored = read(CURRENT_KEY)
  if (stored && list.some((w) => w.id === stored)) return stored
  return list[0]?.id ?? null
}

let currentCache: { id: string | null; list: LocalWorkspace[]; value: LocalWorkspace | null } = { id: null, list: [], value: null }
function getCurrentWorkspace(): LocalWorkspace | null {
  const list = getWorkspaces()
  const id = getCurrentWorkspaceId()
  if (currentCache.id === id && currentCache.list === list) return currentCache.value
  const value = list.find((w) => w.id === id) ?? null
  currentCache = { id, list, value }
  return value
}

let draftCache = ''
function getDraftSlugs() {
  let slugs: string[] = []
  try {
    slugs = Object.keys(localStorage)
      .filter((k) => k.startsWith(DRAFT_PREFIX))
      .map((k) => k.slice(DRAFT_PREFIX.length))
      .sort()
  } catch {
    slugs = []
  }
  const joined = slugs.join(',')
  if (joined !== draftCache) draftCache = joined
  return draftCache
}

// ---------- hooks ----------

export function useWorkspaces(): LocalWorkspace[] {
  return useSyncExternalStore(subscribe, getWorkspaces, () => listCache.value)
}

export function useLocalWorkspace(): LocalWorkspace | null {
  return useSyncExternalStore(subscribe, getCurrentWorkspace, () => null)
}

/** Template slugs that have a saved draft in this browser. */
export function useDraftSlugs() {
  const joined = useSyncExternalStore(subscribe, getDraftSlugs, () => '')
  return joined ? joined.split(',') : []
}

export function useChecklistHidden() {
  return useSyncExternalStore(subscribe, () => read(CHECKLIST_KEY) === '1', () => false)
}

// ---------- mutations ----------

/** Create a workspace and make it the current one. Returns its id. */
export function createWorkspace(input: Omit<LocalWorkspace, 'id' | 'createdAt'> & { createdAt?: string }): string {
  const id = uid()
  const ws: LocalWorkspace = {
    id,
    name: input.name,
    serviceType: input.serviceType,
    serviceTypes: input.serviceTypes,
    description: input.description,
    logo: input.logo,
    createdAt: input.createdAt ?? new Date().toISOString(),
  }
  write(LIST_KEY, JSON.stringify([...getWorkspaces(), ws]))
  write(CURRENT_KEY, id)
  emit()
  return id
}

/** Make another workspace the current one. */
export function switchWorkspace(id: string) {
  if (!getWorkspaces().some((w) => w.id === id)) return
  write(CURRENT_KEY, id)
  emit()
}

/** Update a workspace in place (by id). */
export function updateWorkspace(id: string, patch: Partial<Omit<LocalWorkspace, 'id' | 'createdAt'>>) {
  const list = getWorkspaces()
  write(LIST_KEY, JSON.stringify(list.map((w) => (w.id === id ? { ...w, ...patch } : w))))
  emit()
}

/** Delete a workspace. Keeps at least one; if the current one is deleted, switches to another. */
export function deleteWorkspace(id: string) {
  const list = getWorkspaces()
  if (list.length <= 1) return
  const wasCurrent = getCurrentWorkspaceId() === id
  const next = list.filter((w) => w.id !== id)
  write(LIST_KEY, JSON.stringify(next))
  if (wasCurrent) write(CURRENT_KEY, next[0].id)
  emit()
}

/** Update an existing workspace (by id); adds it if it is new. */
export function saveWorkspace(w: LocalWorkspace) {
  const list = getWorkspaces()
  const exists = list.some((x) => x.id === w.id)
  const next = exists ? list.map((x) => (x.id === w.id ? w : x)) : [...list, w]
  write(LIST_KEY, JSON.stringify(next))
  if (!exists) write(CURRENT_KEY, w.id)
  emit()
}

export function setChecklistHidden(hidden: boolean) {
  try {
    if (hidden) localStorage.setItem(CHECKLIST_KEY, '1')
    else localStorage.removeItem(CHECKLIST_KEY)
  } catch {
    /* ignore */
  }
  emit()
}
